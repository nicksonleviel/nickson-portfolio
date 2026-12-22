import "server-only";
import { createFixtureSnapshot } from "@/dev/fixtures";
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
import { projectsKeptOnDiscard, toPublishedSnapshot } from "@/services/publishing";
import type { AnalyticsReport, LinkReport, MediaAsset, Repositories, ResumeSlot, VersionRecord } from "../types";

/**
 * DEVELOPMENT-ONLY in-memory repository. Data lives in the Node process and
 * resets on restart. This is a prototype stand-in for Firestore, not a backend.
 */

type Version = { meta: VersionMeta; content: ContentSnapshot };
type Store = {
  draft: ContentSnapshot;
  versions: Version[];
  activeId: string | null;
  media: MediaAsset[];
  links: LinkReport[];
};

const clone = <T>(v: T): T => structuredClone(v);

function seed(): Store {
  const full = createFixtureSnapshot();
  const v2Content: ContentSnapshot = { ...clone(full), projects: full.projects.filter((p) => p.id !== "p4") };
  const v1Content: ContentSnapshot = {
    ...clone(v2Content),
    projects: v2Content.projects.slice(0, 2),
    experience: [],
  };
  const now = Date.now();
  const v1: Version = {
    meta: { id: "v1", number: 1, createdAt: new Date(now - 9 * 86400_000).toISOString(), note: "Initial sample version", projectCount: 2 },
    content: v1Content,
  };
  const v2: Version = {
    meta: { id: "v2", number: 2, createdAt: new Date(now - 2 * 86400_000).toISOString(), note: "Added sample experience and a third project", projectCount: 3 },
    content: v2Content,
  };
  return { draft: full, versions: [v1, v2], activeId: "v2", media: [], links: [] };
}

// Versioned key: a hot-reloaded dev server must not keep a store built for an older content shape.
const g = globalThis as unknown as { __mockStoreV4?: Store };
function store(): Store {
  return (g.__mockStoreV4 ??= seed());
}

function upsert<T extends { id: string; order?: number }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, { ...item, order: list.length } as T];
  const next = [...list];
  next[i] = item;
  return next;
}

function reorder<T extends { id: string; order: number }>(list: T[], ids: string[]): T[] {
  const map = new Map(list.map((x) => [x.id, x]));
  const ordered = ids.map((id) => map.get(id)).filter((x): x is T => !!x);
  const rest = list.filter((x) => !ids.includes(x.id));
  return [...ordered, ...rest].map((x, i) => ({ ...x, order: i }));
}

const sortByOrder = <T extends { order: number }>(l: T[]) => [...l].sort((a, b) => a.order - b.order);

/** Deterministic pseudo-random so the prototype charts do not jump on refresh. */
function seeded(n: number) {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function buildRepository(): Repositories {
  return {
    async getPublished(): Promise<PublishedContent | null> {
      const s = store();
      const v = s.versions.find((x) => x.meta.id === s.activeId);
      return v ? clone({ version: v.meta, content: v.content }) : null;
    },

    async getDraft() {
      const d = clone(store().draft);
      d.projects = sortByOrder(d.projects);
      d.experience = sortByOrder(d.experience);
      d.education = sortByOrder(d.education);
      d.skills = sortByOrder(d.skills);
      d.certifications = sortByOrder(d.certifications);
      return d;
    },
    async saveProfile(profile: Profile) {
      store().draft.profile = clone(profile);
    },
    async saveSiteConfig(config: SiteConfig) {
      store().draft.siteConfig = clone(config);
    },
    async saveResume(slot: ResumeSlot, resume: Resume | null) {
      const config = store().draft.siteConfig;
      const value = resume ? clone(resume) : null;
      if (slot === "id") config.resumeId = value;
      else config.resume = value;
    },
    async upsertProject(project: Project) {
      const s = store();
      s.draft.projects = upsert(s.draft.projects, clone(project));
    },
    async deleteProject(id) {
      const s = store();
      const rest = sortByOrder(s.draft.projects).filter((p) => p.id !== id);
      s.draft.projects = reorder(rest, rest.map((p) => p.id));
    },
    async reorderProjects(ids) {
      const s = store();
      s.draft.projects = reorder(s.draft.projects, ids);
    },
    async upsertExperience(entry: Experience) {
      const s = store();
      s.draft.experience = upsert(s.draft.experience, clone(entry));
    },
    async deleteExperience(id) {
      const s = store();
      s.draft.experience = s.draft.experience.filter((e) => e.id !== id);
    },
    async reorderExperience(ids) {
      const s = store();
      s.draft.experience = reorder(s.draft.experience, ids);
    },
    async upsertEducation(entry: Education) {
      const s = store();
      s.draft.education = upsert(s.draft.education, clone(entry));
    },
    async deleteEducation(id) {
      const s = store();
      s.draft.education = s.draft.education.filter((e) => e.id !== id);
    },
    async reorderEducation(ids) {
      const s = store();
      s.draft.education = reorder(s.draft.education, ids);
    },
    async saveSkills(categories: SkillCategory[]) {
      store().draft.skills = clone(categories).map((c, i) => ({ ...c, order: i }));
    },
    async upsertCertification(entry: Certification) {
      const s = store();
      s.draft.certifications = upsert(s.draft.certifications, clone(entry));
    },
    async deleteCertification(id) {
      const s = store();
      s.draft.certifications = s.draft.certifications.filter((c) => c.id !== id);
    },
    async reorderCertifications(ids) {
      const s = store();
      s.draft.certifications = reorder(s.draft.certifications, ids);
    },
    async discardDraft() {
      const s = store();
      const active = s.versions.find((v) => v.meta.id === s.activeId);
      if (!active) return;
      const kept = projectsKeptOnDiscard(s.draft.projects, active.content.projects);
      s.draft = clone(active.content);
      s.draft.projects.push(...kept);
    },

    async createAndActivateVersion(note: string) {
      const s = store();
      const number = Math.max(0, ...s.versions.map((v) => v.meta.number)) + 1;
      const content = toPublishedSnapshot(clone(s.draft));
      const meta: VersionMeta = {
        id: `v${number}`,
        number,
        createdAt: new Date().toISOString(),
        note: note.trim().slice(0, 200),
        projectCount: content.projects.length,
      };
      // Version is written completely before the pointer moves.
      s.versions.push({ meta, content });
      s.activeId = meta.id;
      return meta;
    },
    async listVersions(): Promise<VersionRecord[]> {
      const s = store();
      return [...s.versions]
        .sort((a, b) => b.meta.number - a.meta.number)
        .map((v) => ({ ...v.meta, active: v.meta.id === s.activeId }));
    },
    async getVersion(id) {
      const v = store().versions.find((x) => x.meta.id === id);
      return v ? clone({ version: v.meta, content: v.content }) : null;
    },
    async activateVersion(id) {
      const s = store();
      const v = s.versions.find((x) => x.meta.id === id);
      if (!v) throw new Error("Version not found");
      s.activeId = id;
      return v.meta;
    },

    async listMedia() {
      return clone(store().media).reverse();
    },
    async addMedia(asset) {
      store().media.push(clone(asset));
    },
    async updateMediaAlt(id, alt) {
      const m = store().media.find((x) => x.id === id);
      if (m) m.ref.alt = clone(alt);
    },
    async deleteMedia(id) {
      const s = store();
      s.media = s.media.filter((m) => m.id !== id);
    },

    async recordView() {
      // The prototype report is generated, so there is nothing to record.
    },
    async getReport(rangeDays): Promise<AnalyticsReport> {
      const s = store();
      const today = new Date();
      const daily = Array.from({ length: rangeDays }, (_, i) => {
        const d = new Date(today);
        d.setDate(today.getDate() - (rangeDays - 1 - i));
        const base = 18 + Math.round(seeded(i + 3) * 26);
        const weekend = [0, 6].includes(d.getDay()) ? 0.6 : 1;
        return { date: d.toISOString().slice(0, 10), views: Math.round(base * weekend) };
      });
      const totalViews = daily.reduce((a, d) => a + d.views, 0);
      const slugs = s.draft.projects.filter((p) => p.visibility === "visible").map((p) => p.slug);
      const topProjects = slugs
        .map((slug, i) => ({ slug, views: Math.round(totalViews * (0.22 - i * 0.04) * (0.8 + seeded(i + 11) * 0.4)) }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 5);
      const topPages = [
        { path: "/", views: Math.round(totalViews * 0.46) },
        { path: "/projects", views: Math.round(totalViews * 0.24) },
        { path: "/about", views: Math.round(totalViews * 0.14) },
        { path: "/cv", views: Math.round(totalViews * 0.06) },
      ];
      return { rangeDays, totalViews, daily, topPages, topProjects, synthetic: true };
    },

    async listLinks() {
      return clone(store().links).reverse();
    },
    async createLink(link) {
      const { links } = store();
      if (links.some((l) => l.code === link.code)) return false;
      links.push({ ...clone(link), visits: 0, lastVisit: null, projects: {} });
      return true;
    },
    async deleteLink(code) {
      const s = store();
      s.links = s.links.filter((l) => l.code !== code);
    },
    async recordLinkView(code, { visit, slug }) {
      const link = store().links.find((l) => l.code === code);
      if (!link) return;
      if (visit) {
        link.visits += 1;
        link.lastVisit = new Date().toISOString().slice(0, 10);
      }
      if (slug) link.projects[slug] = (link.projects[slug] ?? 0) + 1;
    },
  };
}

let repo: Repositories | undefined;
export function getMockRepository(): Repositories {
  return (repo ??= buildRepository());
}
