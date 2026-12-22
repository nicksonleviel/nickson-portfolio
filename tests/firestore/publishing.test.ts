import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import { adminDb } from "@/lib/firebase/admin";
import { getFirestoreRepository } from "@/repositories/firestore/firestore-repository";
import { saveSkillsAction } from "@/features/career/actions";
import { saveFocusesAction } from "@/features/focus/actions";
import { saveProjectAction } from "@/features/projects/actions";
import { createLinkAction, deleteLinkAction } from "@/features/links/actions";
import { discardDraftAction, publishAction, rollbackAction } from "@/features/publishing/actions";
import { contentSnapshotSchema } from "@/lib/validation/content";
import { summarizeChanges } from "@/services/publishing";

const { updateTag, session } = vi.hoisted(() => ({ updateTag: vi.fn(), session: { uid: "admin-uid" as string | null } }));
vi.mock("next/cache", () => ({ updateTag, cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {} }));
// Sign-in itself is covered by tests/unit/authorization.test.ts.
vi.mock("@/lib/auth/session", () => ({ getAdminUid: async () => session.uid }));

const repo = getFirestoreRepository();
const BASE = `http://${process.env.FIRESTORE_EMULATOR_HOST}`;
const DOCUMENTS = "projects/demo-portfolio/databases/(default)/documents";

async function saveDraft(change: (d: ReturnType<typeof createFixtureSnapshot>) => void = () => {}) {
  const draft = createFixtureSnapshot();
  change(draft);
  await repo.saveProfile(draft.profile);
  await repo.saveSiteConfig(draft.siteConfig);
  await repo.saveSkills(draft.skills);
  for (const p of draft.projects) await repo.upsertProject(p);
  for (const e of draft.experience) await repo.upsertExperience(e);
  for (const e of draft.education) await repo.upsertEducation(e);
  for (const c of draft.certifications) await repo.upsertCertification(c);
  return draft;
}

async function rename(fullName: string) {
  await repo.saveProfile({ ...(await repo.getDraft()).profile, fullName });
}
const liveName = async () => (await repo.getPublished())?.content.profile.fullName;

beforeEach(async () => {
  const cleared = await fetch(`${BASE}/emulator/v1/${DOCUMENTS}`, { method: "DELETE" });
  expect(cleared.ok).toBe(true);
  updateTag.mockReset();
  session.uid = "admin-uid";
});

describe("publish", () => {
  it("makes the draft live without hidden projects and refreshes the site", async () => {
    const draft = await saveDraft((d) => (d.projects[1].visibility = "hidden"));
    expect(await repo.getPublished()).toBeNull();

    expect(await publishAction({ note: "  First  " })).toEqual({ ok: true, data: { version: 1 } });

    const live = await repo.getPublished();
    expect(live?.version).toMatchObject({ id: "v1", number: 1, note: "First", projectCount: 3 });
    expect(live?.content).toEqual({ ...draft, projects: draft.projects.filter((p) => p.id !== "p2") });
    expect(updateTag).toHaveBeenCalledWith("published");
    expect((await adminDb().doc("siteState/current").get()).data()).toMatchObject({ activeVersionId: "v1", previousVersionId: null, activatedBy: "admin-uid" });
  });

  it("keeps later draft edits private, and old versions unchanged", async () => {
    await saveDraft();
    await publishAction({ note: "" });
    await rename("Second Name");
    expect(await liveName()).toBe("Sample Developer");

    await publishAction({ note: "" });
    expect(await liveName()).toBe("Second Name");
    expect((await repo.getVersion("v1"))?.content.profile.fullName).toBe("Sample Developer");
    expect((await repo.listVersions()).map((v) => [v.id, v.active])).toEqual([["v2", true], ["v1", false]]);
  });

  it("refuses a draft with errors and writes nothing", async () => {
    await saveDraft((d) => (d.profile.fullName = ""));
    expect(await publishAction({ note: "" })).toMatchObject({ ok: false, error: expect.stringContaining("Cannot publish") });
    expect((await adminDb().collection("publishedVersions").get()).size).toBe(0);
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("leaves the live site alone when a publish fails part-way", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await saveDraft();
    await publishAction({ note: "" });
    updateTag.mockReset();

    // Two documents that claim the same id: one overwrites the other in the snapshot, so verification must fail.
    const copy = (await adminDb().doc("drafts/main/skills/k1").get()).data()!;
    await adminDb().doc("drafts/main/skills/duplicate").set(copy);
    await rename("Should Not Go Live");

    expect(await publishAction({ note: "" })).toEqual({ ok: false, error: "Something went wrong. Nothing was changed." });
    expect(await liveName()).toBe("Sample Developer");
    expect((await adminDb().doc("publishedVersions/v2").get()).get("status")).toBe("failed");
    expect((await repo.listVersions()).map((v) => v.id)).toEqual(["v1"]);
    expect(await rollbackAction({ versionId: "v2" })).toMatchObject({ ok: false });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("gives simultaneous publishes different version numbers", async () => {
    await saveDraft();
    const results = await Promise.all([publishAction({ note: "a" }), publishAction({ note: "b" })]);
    expect(results.map((r) => r.ok && r.data?.version).sort()).toEqual([1, 2]);
  });
});

describe("rollback", () => {
  it("makes an earlier version live and does not touch the draft", async () => {
    await saveDraft();
    await publishAction({ note: "" });
    await rename("Second Name");
    await publishAction({ note: "" });
    await rename("Unpublished Name");
    updateTag.mockReset();

    expect(await rollbackAction({ versionId: "v1" })).toEqual({ ok: true, data: { version: 1 } });
    expect(await liveName()).toBe("Sample Developer");
    expect((await repo.getDraft()).profile.fullName).toBe("Unpublished Name");
    expect(updateTag).toHaveBeenCalledWith("published");
    expect((await adminDb().doc("siteState/current").get()).data()).toMatchObject({ activeVersionId: "v1", previousVersionId: "v2" });
  });

  it("refuses versions that do not exist, are unfinished, or address another path", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await saveDraft();
    await publishAction({ note: "" });
    await adminDb().doc("publishedVersions/v9").set({ number: 9, createdAt: "", note: "", projectCount: 0, status: "writing" });
    for (const versionId of ["v404", "v9", "../drafts/main", ""]) expect((await rollbackAction({ versionId })).ok).toBe(false);
    expect((await repo.getPublished())?.version.id).toBe("v1");
  });
});

describe("discard draft", () => {
  it("returns to the live version but keeps hidden projects that were never published", async () => {
    const draft = await saveDraft((d) => (d.projects[1].visibility = "hidden"));
    await publishAction({ note: "" });

    const [live, hidden] = (await repo.getDraft()).projects;
    await rename("Unpublished Name");
    await repo.upsertProject({ ...live, visibility: "hidden", title: { en: "Edited", id: "" } });
    await repo.upsertProject({ ...live, id: "new-visible", slug: "new-visible" });
    await repo.deleteExperience("e1");

    expect((await discardDraftAction()).ok).toBe(true);

    const after = await repo.getDraft();
    expect(after).toEqual(draft);
    expect(after.projects.find((p) => p.id === "p2")).toEqual(hidden);
  });

  it("does nothing when nothing is published", async () => {
    const draft = await saveDraft();
    await discardDraftAction();
    expect(await repo.getDraft()).toEqual(draft);
  });
});

describe("content saved before focuses and app details existed", () => {
  /** Writes the old documents directly, exactly as an older version of the site stored them. */
  async function storeOldSite() {
    const old = JSON.parse(readFileSync("tests/fixtures/published-content-v1.json", "utf8"));
    for (const base of ["drafts/main", "publishedVersions/v1"]) {
      const root = adminDb().doc(base);
      await root.collection("singletons").doc("profile").set(old.profile);
      await root.collection("singletons").doc("siteConfig").set(old.siteConfig);
      for (const { sections, ...p } of old.projects) await root.collection("projects").doc(p.id).set({ ...p, sectionsJson: JSON.stringify(sections) });
      for (const list of ["experience", "education", "skills"]) for (const e of old[list]) await root.collection(list).doc(e.id).set(e);
    }
    await adminDb().doc("publishedVersions/v1").set({ number: 1, createdAt: "2026-01-01T00:00:00.000Z", note: "", projectCount: 2, status: "ready" });
    await adminDb().doc("siteState/current").set({ activeVersionId: "v1" });
    await adminDb().doc("siteState/counter").set({ lastNumber: 1 });
    return contentSnapshotSchema.parse(old);
  }

  it("stays live, shows no false changes, and can be published over and restored", async () => {
    const expected = await storeOldSite();
    const live = await repo.getPublished();
    expect(live?.content).toEqual(expected);
    expect(summarizeChanges(await repo.getDraft(), live!.content).total).toBe(0);

    expect(await publishAction({ note: "" })).toEqual({ ok: true, data: { version: 2 } });
    expect(await rollbackAction({ versionId: "v1" })).toEqual({ ok: true, data: { version: 1 } });
    expect((await repo.getPublished())?.content).toEqual(expected);
  });
});

describe("focuses", () => {
  const focus = (id: string, order: number) => ({ id, name: { en: id, id: "" }, title: { en: "", id: "" }, subtitle: { en: "", id: "" }, intro: { en: "", id: "" }, order });

  it("are saved with the tags and app details, and published", async () => {
    const draft = await saveDraft();
    const image = { id: "shot", type: "image" as const, url: "https://res.cloudinary.com/demo/image/upload/a.png", alt: { en: "", id: "" } };
    const app = { ...draft.projects[0].app, device: "ipad" as const, icon: image, screenshots: [image], testFlightUrl: "https://testflight.apple.com/join/AbCd1234" };
    expect((await saveFocusesAction([focus("ai", 0), focus("ios", 1)])).ok).toBe(true);
    expect((await saveProjectAction({ ...draft.projects[0], focuses: ["ai"], app })).ok).toBe(true);
    await publishAction({ note: "" });

    const live = (await repo.getPublished())!.content;
    expect(live.siteConfig.focuses.map((f) => f.id)).toEqual(["ai", "ios"]);
    expect(live.projects[0]).toMatchObject({ focuses: ["ai"], app });
  });

  it("drop tags of a deleted focus the next time a project or the skills are saved", async () => {
    const draft = await saveDraft();
    await saveFocusesAction([focus("software", 0)]);
    await saveProjectAction(draft.projects[1]);
    await saveSkillsAction(draft.skills);
    const after = await repo.getDraft();
    expect(after.projects[1].focuses).toEqual(["software"]);
    expect(new Set(after.skills.flatMap((c) => c.skills.flatMap((s) => s.focuses)))).toEqual(new Set(["software"]));
  });

  it("need a unique link code and an English name", async () => {
    await saveDraft();
    expect((await saveFocusesAction([focus("ios", 0), focus("ios", 1)])).ok).toBe(false);
    expect((await saveFocusesAction([{ ...focus("ios", 0), name: { en: " ", id: "" } }])).ok).toBe(false);
    expect((await repo.getDraft()).siteConfig.focuses).toHaveLength(2);
  });
});

describe("application links", () => {
  const link = { label: "Company, iOS role", code: "k7f3qd", focus: "ios", locale: "en" };

  it("count visits and opened projects, also at the same moment", async () => {
    expect(await createLinkAction(link)).toEqual({ ok: true, data: { code: "k7f3qd" } });
    await Promise.all([
      repo.recordLinkView("k7f3qd", { visit: true }),
      repo.recordLinkView("k7f3qd", { visit: true, slug: "my-app" }),
      repo.recordLinkView("k7f3qd", { visit: false, slug: "my-app" }),
      repo.recordLinkView("k7f3qd", { visit: false }),
    ]);
    const [saved] = await repo.listLinks();
    expect(saved).toMatchObject({ ...link, visits: 2, projects: { "my-app": 2 } });
    expect(saved.lastVisit).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("ignore codes that were never created or are deleted", async () => {
    await repo.recordLinkView("made-up", { visit: true, slug: "my-app" });
    await createLinkAction(link);
    await deleteLinkAction({ code: link.code });
    await repo.recordLinkView(link.code, { visit: true });
    expect(await repo.listLinks()).toEqual([]);
  });

  it("get a random code when none is given, and never overwrite another link", async () => {
    const random = await createLinkAction({ ...link, code: "" });
    expect(random).toMatchObject({ ok: true, data: { code: expect.stringMatching(/^[a-z0-9]{6}$/) } });
    await createLinkAction(link);
    await repo.recordLinkView(link.code, { visit: true });
    expect(await createLinkAction({ ...link, label: "Another" })).toMatchObject({ ok: false, fieldErrors: { code: expect.any(String) } });
    expect((await repo.listLinks()).find((l) => l.code === link.code)).toMatchObject({ label: link.label, visits: 1 });
  });

  it("are never part of the published content", async () => {
    await saveDraft();
    await createLinkAction(link);
    await publishAction({ note: "" });
    expect(JSON.stringify(await repo.getPublished())).not.toContain(link.code);
  });
});

describe("access", () => {
  it("refuses every publishing action when signed out", async () => {
    await saveDraft();
    await publishAction({ note: "" });
    await rename("Unpublished Name");
    session.uid = null;
    for (const result of [await publishAction({ note: "" }), await rollbackAction({ versionId: "v1" }), await discardDraftAction()]) expect(result.ok).toBe(false);
    expect(await liveName()).toBe("Sample Developer");
    expect((await repo.getDraft()).profile.fullName).toBe("Unpublished Name");
  });

  it("blocks browsers from reading or writing Firestore directly", async () => {
    await saveDraft();
    await publishAction({ note: "" });
    for (const path of ["drafts/main/singletons/profile", "publishedVersions/v1", "siteState/current"]) {
      const url = `${BASE}/v1/${DOCUMENTS}/${path}`;
      expect((await fetch(url)).status).toBe(403);
      expect((await fetch(url, { method: "PATCH", body: JSON.stringify({ fields: {} }) })).status).toBe(403);
    }
  });
});

describe("analytics counters", () => {
  it("adds up simultaneous views without losing any", async () => {
    await Promise.all([repo.recordView({ page: "home" }), repo.recordView({ page: "home" }), repo.recordView({ page: "projects", slug: "my-app" })]);
    const report = await repo.getReport(7);
    expect(report.totalViews).toBe(3);
    expect(report.topPages).toEqual([{ path: "/", views: 2 }, { path: "/projects", views: 1 }]);
    expect(report.topProjects).toEqual([{ slug: "my-app", views: 1 }]);
  });
});
