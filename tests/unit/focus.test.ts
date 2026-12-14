import { describe, expect, it } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import { applyFocus } from "@/lib/content/focus";

const ids = (list: { id: string; order: number }[]) => [...list].sort((a, b) => a.order - b.order).map((x) => x.id);

describe("applyFocus", () => {
  it("moves matching projects and skills first and hides nothing", () => {
    const content = createFixtureSnapshot();
    const result = applyFocus(content, "software");
    expect(ids(content.projects)).toEqual(["p1", "p2", "p3", "p4"]);
    expect(ids(result.projects)).toEqual(["p2", "p3", "p1", "p4"]);
    const tags = result.skills.flatMap((c) => [c.skills.some((s) => s.focuses.includes("software"))]);
    expect(tags).toEqual([...tags].sort((a, b) => Number(b) - Number(a)));
    const names = (c: typeof content) => c.skills.flatMap((x) => x.skills.map((s) => s.id)).sort();
    expect(names(result)).toEqual(names(content));
  });

  it("puts matching skills first inside a category", () => {
    const content = createFixtureSnapshot();
    const [category] = content.skills;
    category.skills.forEach((s, i) => (s.focuses = i === category.skills.length - 1 ? ["software"] : []));
    expect(applyFocus(content, "software").skills.find((c) => c.id === category.id)!.skills[0].focuses).toEqual(["software"]);
  });

  it("replaces only the hero texts that were filled in", () => {
    const content = createFixtureSnapshot();
    content.siteConfig.focuses[0].title = { en: "Swift person", id: "" };
    const { profile } = applyFocus(content, content.siteConfig.focuses[0].id);
    expect(profile.title.en).toBe("Swift person");
    expect(profile.intro).toEqual(content.profile.intro);
  });

  it("leaves the content alone for an unknown or missing focus, and never edits its input", () => {
    const content = createFixtureSnapshot();
    expect(applyFocus(content, "nope")).toBe(content);
    expect(applyFocus(content, undefined)).toBe(content);
    applyFocus(content, "software");
    expect(content).toEqual(createFixtureSnapshot());
  });
});
