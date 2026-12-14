import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import { adminDb } from "@/lib/firebase/admin";
import { getFirestoreRepository } from "@/repositories/firestore/firestore-repository";
import { discardDraftAction, publishAction, rollbackAction } from "@/features/publishing/actions";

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
