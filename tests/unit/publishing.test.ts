import { describe, expect, it } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import { projectsKeptOnDiscard, summarizeChanges, toPublishedSnapshot, validateForPublish } from "@/services/publishing";
import type { ContentSnapshot } from "@/lib/validation/content";

const draft = (change: (d: ContentSnapshot) => void = () => {}) => {
  const d = createFixtureSnapshot();
  change(d);
  return d;
};
const errors = (d: ContentSnapshot) => validateForPublish(d).filter((i) => i.level === "error").map((i) => i.message);

describe("validateForPublish", () => {
  it("accepts a complete draft", () => {
    expect(errors(draft())).toEqual([]);
  });

  it.each<[string, (d: ContentSnapshot) => void, RegExp]>([
    ["no name", (d) => (d.profile.fullName = " "), /Full name/],
    ["no title", (d) => (d.profile.title.en = ""), /Professional title/],
    ["no introduction", (d) => (d.profile.intro.en = ""), /Introduction/],
    ["no site name", (d) => (d.siteConfig.siteName = ""), /Website name/],
    ["a duplicate slug", (d) => (d.projects[1].slug = d.projects[0].slug), /Duplicate slug/],
    ["a missing category", (d) => (d.projects[0].category = "gone"), /category that no longer exists/],
    ["a visible project with no summary", (d) => (d.projects[0].summary.en = ""), /needs an English summary/],
    ["an unreadable accent color", (d) => (d.siteConfig.appearance.customAccent = "#777777"), /Button text/],
    ["malformed content", (d) => (d.projects[0].slug = "Not A Slug"), /lowercase/],
  ])("blocks %s", (_name, change, message) => {
    expect(errors(draft(change)).join("\n")).toMatch(message);
  });

  it("does not require hidden projects to be finished", () => {
    expect(errors(draft((d) => Object.assign(d.projects[0], { visibility: "hidden", title: { en: "", id: "" }, category: "gone" })))).toEqual([]);
  });
});

describe("toPublishedSnapshot", () => {
  it("leaves hidden projects out and does not change the draft", () => {
    const d = draft((x) => (x.projects[0].visibility = "hidden"));
    expect(toPublishedSnapshot(d).projects.map((p) => p.id)).toEqual(["p2", "p3", "p4"]);
    expect(d.projects).toHaveLength(4);
  });
});

describe("summarizeChanges", () => {
  it("reports nothing after a publish, and ignores hidden projects and key order", () => {
    const d = draft((x) => (x.projects[3].visibility = "hidden"));
    const live = toPublishedSnapshot(structuredClone(d));
    live.profile = Object.fromEntries(Object.entries(live.profile).reverse()) as typeof live.profile;
    d.projects[3].title.en = "Edited while hidden";
    expect(summarizeChanges(d, live).total).toBe(0);
  });

  it("counts new, modified and removed projects", () => {
    const live = toPublishedSnapshot(draft((x) => x.projects.splice(3, 1)));
    const d = draft((x) => {
      x.projects[0].title.en = "Changed";
      x.projects.splice(1, 1);
    });
    const changes = summarizeChanges(d, live);
    expect(changes.projects).toEqual({ p1: "modified", p3: "unchanged", p4: "new" });
    expect(changes.removedProjects).toBe(1);
    expect(changes.total).toBe(3);
  });
});

describe("projectsKeptOnDiscard", () => {
  it("keeps only hidden projects that are not live", () => {
    const list = [
      { id: "hidden-draft", visibility: "hidden" },
      { id: "hidden-but-live", visibility: "hidden" },
      { id: "new-visible", visibility: "visible" },
    ];
    expect(projectsKeptOnDiscard(list, [{ id: "hidden-but-live" }]).map((p) => p.id)).toEqual(["hidden-draft"]);
  });
});
