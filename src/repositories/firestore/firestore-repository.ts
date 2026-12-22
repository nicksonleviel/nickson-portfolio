import "server-only";
import { FieldPath, FieldValue, type CollectionReference, type DocumentReference, type Firestore, type WriteBatch } from "firebase-admin/firestore";
import { PAGE_PATHS } from "@/lib/analytics/paths";
import { adminDb } from "@/lib/firebase/admin";
import { emptySnapshot } from "@/lib/content/defaults";
import type {
  Certification,
  ContentSnapshot,
  Education,
  Experience,
  Profile,
  Project,
  PublishedContent,
  Resume,
  SiteConfig,
  SkillCategory,
  VersionMeta,
} from "@/lib/validation/content";
import { contentSnapshotSchema } from "@/lib/validation/content";
import { projectsKeptOnDiscard, toPublishedSnapshot } from "@/services/publishing";
import type { AnalyticsReport, LinkReport, MediaAsset, Repositories, ResumeSlot, VersionRecord } from "../types";
import {
  assertDocId,
  decodeCertification,
  decodeEducation,
  decodeExperience,
  decodeMedia,
  decodeProfile,
  decodeProject,
  decodeSiteConfig,
  decodeSkillCategory,
  encodeMedia,
  encodeProject,
} from "./codec";

/**
 * Cloud Firestore implementation of every repository interface.
 *
 * Layout (all documents are plain maps, ids are application-generated):
 *
 *   drafts/main/singletons/{profile|siteConfig}
 *   drafts/main/{projects|experience|education|skills|certifications}/{id}
 *   publishedVersions/{versionId}                       metadata + status
 *   publishedVersions/{versionId}/singletons/...        immutable snapshot
 *   publishedVersions/{versionId}/{projects|...}/{id}
 *   siteState/current                                   { activeVersionId }
 *   media/{id}
 *   analyticsDaily/{YYYY-MM-DD}                         page-view totals
 *   applicationLinks/{code}                             private links and their totals
 *
 * The Admin SDK bypasses Security Rules. Authorization happens in the callers
 * (runAdminAction and requireAdmin), never here.
 */

const LISTS = ["projects", "experience", "education", "skills", "certifications"] as const;
type ListName = (typeof LISTS)[number];

const BATCH_LIMIT = 400; // Firestore allows 500 writes per batch. Leave headroom.

const sortByOrder = <T extends { order: number }>(list: T[]) => [...list].sort((a, b) => a.order - b.order);

/** Applies write operations in batches that stay under the Firestore limit. */
async function commitInChunks(db: Firestore, ops: ((batch: WriteBatch) => void)[]): Promise<void> {
  for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
    const batch = db.batch();
    for (const op of ops.slice(i, i + BATCH_LIMIT)) op(batch);
    await batch.commit();
  }
}

function draftRoot(db: Firestore): DocumentReference {
  return db.doc("drafts/main");
}

function singleton(base: DocumentReference, name: "profile" | "siteConfig"): DocumentReference {
  return base.collection("singletons").doc(name);
}

async function readSnapshot(base: DocumentReference): Promise<ContentSnapshot> {
  const [profile, siteConfig, projects, experience, education, skills, certifications] = await Promise.all([
    singleton(base, "profile").get(),
    singleton(base, "siteConfig").get(),
    base.collection("projects").get(),
    base.collection("experience").get(),
    base.collection("education").get(),
    base.collection("skills").get(),
    base.collection("certifications").get(),
  ]);
  const defaults = emptySnapshot();
  return {
    profile: profile.exists ? decodeProfile(profile.data()) : defaults.profile,
    siteConfig: siteConfig.exists ? decodeSiteConfig(siteConfig.data()) : defaults.siteConfig,
    projects: sortByOrder(projects.docs.map((d) => decodeProject(d.id, d.data()))),
    experience: sortByOrder(experience.docs.map((d) => decodeExperience(d.id, d.data()))),
    education: sortByOrder(education.docs.map((d) => decodeEducation(d.id, d.data()))),
    skills: sortByOrder(skills.docs.map((d) => decodeSkillCategory(d.id, d.data()))),
    certifications: sortByOrder(certifications.docs.map((d) => decodeCertification(d.id, d.data()))),
  };
}

/** Write operations that create a complete snapshot under `base`. */
function snapshotOps(base: DocumentReference, snapshot: ContentSnapshot): ((batch: WriteBatch) => void)[] {
  const ops: ((batch: WriteBatch) => void)[] = [
    (b) => b.set(singleton(base, "profile"), snapshot.profile),
    (b) => b.set(singleton(base, "siteConfig"), snapshot.siteConfig),
  ];
  for (const p of snapshot.projects) ops.push((b) => b.set(base.collection("projects").doc(assertDocId(p.id)), encodeProject(p)));
  for (const e of snapshot.experience) ops.push((b) => b.set(base.collection("experience").doc(assertDocId(e.id)), e));
  for (const e of snapshot.education) ops.push((b) => b.set(base.collection("education").doc(assertDocId(e.id)), e));
  for (const s of snapshot.skills) ops.push((b) => b.set(base.collection("skills").doc(assertDocId(s.id)), s));
  for (const c of snapshot.certifications) ops.push((b) => b.set(base.collection("certifications").doc(assertDocId(c.id)), c));
  return ops;
}

/** Sets `order` on every document of a collection to match `orderedIds`, then the remaining ones. */
async function applyOrder(db: Firestore, col: CollectionReference, orderedIds: string[]): Promise<void> {
  const snap = await col.get();
  const byId = new Map(snap.docs.map((d) => [d.id, d]));
  const requested = orderedIds.filter((id, i) => byId.has(id) && orderedIds.indexOf(id) === i);
  const rest = snap.docs
    .filter((d) => !requested.includes(d.id))
    .sort((a, b) => (a.get("order") as number) - (b.get("order") as number))
    .map((d) => d.id);
  const ops: ((batch: WriteBatch) => void)[] = [];
  [...requested, ...rest].forEach((id, index) => {
    const doc = byId.get(id)!;
    if (doc.get("order") !== index) ops.push((b) => b.update(doc.ref, { order: index }));
  });
  await commitInChunks(db, ops);
}

async function upsertInList(db: Firestore, list: ListName, id: string, data: Record<string, unknown>): Promise<void> {
  const col = draftRoot(db).collection(list);
  const ref = col.doc(assertDocId(id));
  const existing = await ref.get();
  if (existing.exists) {
    await ref.set(data);
    return;
  }
  // New entries go to the end of the list.
  const count = (await col.count().get()).data().count;
  await ref.set({ ...data, order: count });
}

async function deleteFromList(db: Firestore, list: ListName, id: string): Promise<void> {
  const col = draftRoot(db).collection(list);
  const ref = col.doc(assertDocId(id));
  const snap = await col.get();
  const rest = snap.docs
    .filter((d) => d.id !== id)
    .sort((a, b) => (a.get("order") as number) - (b.get("order") as number));
  const ops: ((batch: WriteBatch) => void)[] = [(b) => b.delete(ref)];
  rest.forEach((d, index) => {
    if (d.get("order") !== index) ops.push((b) => b.update(d.ref, { order: index }));
  });
  await commitInChunks(db, ops);
}

function toMeta(id: string, data: FirebaseFirestore.DocumentData): VersionMeta {
  return {
    id,
    number: data.number as number,
    createdAt: data.createdAt as string,
    note: (data.note as string) ?? "",
    projectCount: (data.projectCount as number) ?? 0,
  };
}

async function activeVersionId(db: Firestore): Promise<string | null> {
  const current = await db.doc("siteState/current").get();
  const id = current.exists ? (current.get("activeVersionId") as unknown) : null;
  return typeof id === "string" && id ? id : null;
}

async function readVersion(db: Firestore, id: string): Promise<PublishedContent | null> {
  const ref = db.collection("publishedVersions").doc(assertDocId(id));
  const meta = await ref.get();
  // A version still being written, or one that failed part-way, is never readable.
  if (!meta.exists || meta.get("status") !== "ready") return null;
  return { version: toMeta(id, meta.data()!), content: await readSnapshot(ref) };
}

/** gRPC status codes the Admin SDK puts on its errors. */
const NOT_FOUND = 5;
const ALREADY_EXISTS = 6;
const hasCode = (error: unknown, code: number) => (error as { code?: unknown } | null)?.code === code;

const utcDay = (d: Date) => d.toISOString().slice(0, 10);

/** The last `rangeDays` calendar days (UTC), oldest first, ending today. */
function lastDays(rangeDays: number): string[] {
  const today = new Date();
  return Array.from({ length: rangeDays }, (_, i) =>
    utcDay(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (rangeDays - 1 - i)))),
  );
}
function build(): Repositories {
  const db = () => adminDb();

  return {
    /* ----------------------------- published ----------------------------- */
    async getPublished() {
      const id = await activeVersionId(db());
      return id ? readVersion(db(), id) : null;
    },

    /* -------------------------------- draft ------------------------------ */
    async getDraft() {
      return readSnapshot(draftRoot(db()));
    },
    async saveProfile(profile: Profile) {
      await singleton(draftRoot(db()), "profile").set(profile);
    },
    async saveSiteConfig(config: SiteConfig) {
      await singleton(draftRoot(db()), "siteConfig").set(config);
    },
    async saveResume(slot: ResumeSlot, resume: Resume | null) {
      const ref = singleton(draftRoot(db()), "siteConfig");
      await db().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const config = snap.exists ? decodeSiteConfig(snap.data()) : emptySnapshot().siteConfig;
        tx.set(ref, slot === "id" ? { ...config, resumeId: resume } : { ...config, resume });
      });
    },
    async upsertProject(project: Project) {
      await upsertInList(db(), "projects", project.id, encodeProject(project));
    },
    async deleteProject(id) {
      await deleteFromList(db(), "projects", id);
    },
    async reorderProjects(ids) {
      await applyOrder(db(), draftRoot(db()).collection("projects"), ids);
    },
    async upsertExperience(entry: Experience) {
      await upsertInList(db(), "experience", entry.id, entry);
    },
    async deleteExperience(id) {
      await deleteFromList(db(), "experience", id);
    },
    async reorderExperience(ids) {
      await applyOrder(db(), draftRoot(db()).collection("experience"), ids);
    },
    async upsertEducation(entry: Education) {
      await upsertInList(db(), "education", entry.id, entry);
    },
    async deleteEducation(id) {
      await deleteFromList(db(), "education", id);
    },
    async reorderEducation(ids) {
      await applyOrder(db(), draftRoot(db()).collection("education"), ids);
    },
    async saveSkills(categories: SkillCategory[]) {
      const col = draftRoot(db()).collection("skills");
      const keep = new Set(categories.map((c) => assertDocId(c.id)));
      const existing = await col.get();
      const ops: ((batch: WriteBatch) => void)[] = [];
      for (const d of existing.docs) if (!keep.has(d.id)) ops.push((b) => b.delete(d.ref));
      categories.forEach((c, order) => ops.push((b) => b.set(col.doc(c.id), { ...c, order })));
      await commitInChunks(db(), ops);
    },
    async upsertCertification(entry: Certification) {
      await upsertInList(db(), "certifications", entry.id, entry);
    },
    async deleteCertification(id) {
      await deleteFromList(db(), "certifications", id);
    },
    async reorderCertifications(ids) {
      await applyOrder(db(), draftRoot(db()).collection("certifications"), ids);
    },
    async discardDraft() {
      const active = await this.getPublished();
      if (!active) return;
      const base = draftRoot(db());
      const ops: ((batch: WriteBatch) => void)[] = [];
      // Write the live content first, then remove what is left over, so a failure part-way never leaves the draft empty.
      ops.push(...snapshotOps(base, active.content));
      for (const list of LISTS) {
        const existing = await base.collection(list).get();
        const keep = new Set(active.content[list].map((entry) => entry.id));
        if (list === "projects") {
          const drafts = existing.docs.map((d) => ({ id: d.id, visibility: d.get("visibility") as unknown }));
          for (const p of projectsKeptOnDiscard(drafts, active.content.projects)) keep.add(p.id);
        }
        for (const d of existing.docs) if (!keep.has(d.id)) ops.push((b) => b.delete(d.ref));
      }
      await commitInChunks(db(), ops);
    },

    /* ------------------------------ versions ----------------------------- */
    async createAndActivateVersion(note, publishedBy) {
      const database = db();
      const draft = await readSnapshot(draftRoot(database));
      const snapshot = toPublishedSnapshot(draft);
      // Last line of defence: never write a snapshot the public site could not render.
      if (!contentSnapshotSchema.safeParse(snapshot).success) throw new Error("Draft failed validation.");

      // 1. Reserve a unique, increasing version number.
      const counter = database.doc("siteState/counter");
      const number = await database.runTransaction(async (tx) => {
        const current = await tx.get(counter);
        const next = ((current.exists ? (current.get("lastNumber") as number) : 0) || 0) + 1;
        tx.set(counter, { lastNumber: next });
        return next;
      });
      const id = `v${number}`;
      const ref = database.collection("publishedVersions").doc(id);
      const createdAt = new Date().toISOString();
      const trimmedNote = note.trim().slice(0, 200);

      // 2. The version is invisible to the public site and to rollback until it is "ready".
      await ref.create({ number, createdAt, note: trimmedNote, projectCount: snapshot.projects.length, status: "writing", publishedBy });
      try {
        // 3. Write the immutable snapshot in chunks.
        await commitInChunks(database, snapshotOps(ref, snapshot));

        // 4. Verify that every document landed before trusting the version.
        const expected: Record<ListName, number> = {
          projects: snapshot.projects.length,
          experience: snapshot.experience.length,
          education: snapshot.education.length,
          skills: snapshot.skills.length,
          certifications: snapshot.certifications.length,
        };
        for (const list of LISTS) {
          const written = (await ref.collection(list).count().get()).data().count;
          if (written !== expected[list]) throw new Error(`Snapshot verification failed for ${list}.`);
        }
        const singletons = (await ref.collection("singletons").count().get()).data().count;
        if (singletons !== 2) throw new Error("Snapshot verification failed for singletons.");

        // 5. Metadata: the version is now complete and immutable.
        await ref.update({ status: "ready", readyAt: new Date().toISOString() });
      } catch (error) {
        // Leave the active pointer untouched. Mark the attempt so it is never listed or restored.
        await ref.update({ status: "failed" }).catch(() => undefined);
        throw error;
      }

      // 6. The pointer moves last, and only after everything above succeeded.
      const previous = await activeVersionId(database);
      await database.doc("siteState/current").set({
        activeVersionId: id,
        previousVersionId: previous,
        activatedAt: new Date().toISOString(),
        activatedBy: publishedBy,
      });
      return { id, number, createdAt, note: trimmedNote, projectCount: snapshot.projects.length };
    },
    async listVersions(): Promise<VersionRecord[]> {
      const [snap, active] = await Promise.all([
        db().collection("publishedVersions").orderBy("number", "desc").limit(50).get(),
        activeVersionId(db()),
      ]);
      return snap.docs
        .filter((d) => d.get("status") === "ready")
        .map((d) => ({ ...toMeta(d.id, d.data()), active: d.id === active }));
    },
    async getVersion(id) {
      return readVersion(db(), id);
    },
    async activateVersion(id, activatedBy) {
      const database = db();
      // Only a complete ("ready") version that still decodes against the current schema can go live.
      const version = await readVersion(database, id);
      if (!version) throw new Error("Version is not available.");
      const previous = await activeVersionId(database);
      await database.doc("siteState/current").set({
        activeVersionId: id,
        previousVersionId: previous,
        activatedAt: new Date().toISOString(),
        activatedBy,
      });
      return version.version;
    },

    /* -------------------------------- media ------------------------------ */
    async listMedia() {
      const snap = await db().collection("media").orderBy("createdAt", "desc").limit(500).get();
      return snap.docs.map((d) => decodeMedia(d.id, d.data()));
    },
    async addMedia(asset: MediaAsset) {
      await db().collection("media").doc(assertDocId(asset.id)).set(encodeMedia(asset));
    },
    async updateMediaAlt(id, alt) {
      await db().collection("media").doc(assertDocId(id)).update({ "ref.alt": alt });
    },
    async deleteMedia(id) {
      await db().collection("media").doc(assertDocId(id)).delete();
    },

    /* ------------------------------ analytics ---------------------------- */
    async recordView({ page, slug }) {
      // One document per day. FieldValue.increment is atomic, so concurrent views are not lost.
      const update: Record<string, unknown> = { total: FieldValue.increment(1), pages: { [page]: FieldValue.increment(1) } };
      if (slug) update.projects = { [slug]: FieldValue.increment(1) };
      await db().collection("analyticsDaily").doc(utcDay(new Date())).set(update, { merge: true });
    },
    async getReport(rangeDays) {
      const days = lastDays(rangeDays);
      const snaps = await db().getAll(...days.map((day) => db().collection("analyticsDaily").doc(day)));
      const pages = new Map<string, number>();
      const projects = new Map<string, number>();
      const daily = snaps.map((snap, i) => {
        const data = snap.exists ? snap.data() : undefined;
        for (const [key, n] of Object.entries((data?.pages ?? {}) as Record<string, number>)) pages.set(key, (pages.get(key) ?? 0) + n);
        for (const [key, n] of Object.entries((data?.projects ?? {}) as Record<string, number>)) projects.set(key, (projects.get(key) ?? 0) + n);
        return { date: days[i], views: (data?.total as number | undefined) ?? 0 };
      });
      const rank = <T,>(map: Map<string, number>, shape: (key: string, views: number) => T, limit: number) =>
        [...map.entries()].filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, limit).map(([k, n]) => shape(k, n));
      return {
        rangeDays,
        totalViews: daily.reduce((sum, d) => sum + d.views, 0),
        daily,
        topPages: rank(pages, (key, views) => ({ path: PAGE_PATHS[key as keyof typeof PAGE_PATHS] ?? `/${key}`, views }), 10),
        topProjects: rank(projects, (slug, views) => ({ slug, views }), 5),
        synthetic: false,
      } satisfies AnalyticsReport;
    },

    /* -------------------------- application links ------------------------ */
    async listLinks() {
      const snap = await db().collection("applicationLinks").orderBy("createdAt", "desc").limit(500).get();
      return snap.docs.map((d): LinkReport => {
        const data = d.data();
        return {
          code: d.id,
          label: data.label as string,
          focus: (data.focus as string) ?? "",
          locale: data.locale === "id" ? "id" : "en",
          createdAt: data.createdAt as string,
          visits: (data.visits as number) ?? 0,
          lastVisit: (data.lastVisit as string) ?? null,
          projects: (data.projects as Record<string, number>) ?? {},
        };
      });
    },
    async createLink({ code, ...link }) {
      try {
        await db().collection("applicationLinks").doc(assertDocId(code)).create({ ...link, visits: 0, lastVisit: null, projects: {} });
        return true;
      } catch (error) {
        if (hasCode(error, ALREADY_EXISTS)) return false;
        throw error;
      }
    },
    async deleteLink(code) {
      await db().collection("applicationLinks").doc(assertDocId(code)).delete();
    },
    async recordLinkView(code, { visit, slug }) {
      const changes: [FieldPath, unknown][] = [];
      if (visit) changes.push([new FieldPath("visits"), FieldValue.increment(1)], [new FieldPath("lastVisit"), utcDay(new Date())]);
      if (slug) changes.push([new FieldPath("projects", slug), FieldValue.increment(1)]);
      const [first, ...rest] = changes;
      if (!first) return;
      try {
        // update() fails for a document that does not exist, so a made-up code can never create one.
        await db().collection("applicationLinks").doc(assertDocId(code)).update(first[0], first[1], ...rest.flat());
      } catch (error) {
        if (!hasCode(error, NOT_FOUND)) throw error;
      }
    },
  };
}

let repo: Repositories | undefined;
export function getFirestoreRepository(): Repositories {
  return (repo ??= build());
}
