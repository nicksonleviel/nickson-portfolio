import { describe, expect, it } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import { extraLinks } from "@/lib/content/project-links";
import { certificationSchema, contentSnapshotSchema, emptyAppShowcase } from "@/lib/validation/content";
import { summarizeChanges, toPublishedSnapshot } from "@/services/publishing";

const [certification, award] = createFixtureSnapshot().certifications;
const errors = (value: unknown) => certificationSchema.safeParse(value).error?.issues.map((i) => i.path.join(".")) ?? [];

describe("certifications and awards", () => {
  it("needs a title, issuer and month", () => {
    expect(errors(award)).toEqual([]);
    expect(errors({ ...award, title: { en: " ", id: "" }, issuer: "", date: "2025" })).toEqual(["title.en", "issuer", "date"]);
  });

  it("accepts only https verification links", () => {
    expect(errors({ ...award, url: "javascript:alert(1)" })).toEqual(["url"]);
    expect(errors({ ...award, url: "http://example.com" })).toEqual(["url"]);
  });

  it("never stores an image that was not confirmed safe", () => {
    expect(errors({ ...certification, imageChecked: false })).toEqual(["imageChecked"]);
  });

  it("content published before certifications existed still loads, with none", () => {
    const old: Record<string, unknown> = { ...createFixtureSnapshot() };
    delete old.certifications;
    expect(contentSnapshotSchema.parse(old).certifications).toEqual([]);
  });

  it("a change to them counts as something to publish", () => {
    const draft = createFixtureSnapshot();
    const published = toPublishedSnapshot(createFixtureSnapshot());
    expect(summarizeChanges(draft, published).certifications).toBe(false);
    draft.certifications.pop();
    expect(summarizeChanges(draft, published)).toMatchObject({ certifications: true, total: 1 });
  });
});

describe("project links beside the store buttons", () => {
  const app = { ...emptyAppShowcase(), appStoreUrl: "https://apps.apple.com/app/niot/id123456789", testFlightUrl: "https://testflight.apple.com/join/AbCd1234" };
  const link = (url: string) => ({ id: url, label: { en: "x", id: "" }, url });

  it("leaves out links that repeat a button", () => {
    const links = [
      link("https://apps.apple.com/id/app/niot-planner/id123456789?l=en"),
      link("https://testflight.apple.com/join/AbCd1234/"),
      link("https://apps.apple.com/app/other/id999"),
      link("https://github.com/example/niot"),
    ];
    expect(extraLinks({ app, links }).map((l) => l.url)).toEqual(["https://apps.apple.com/app/other/id999", "https://github.com/example/niot"]);
  });

  it("keeps every link when there are no buttons", () => {
    const links = [link("https://apps.apple.com/app/niot/id123456789")];
    expect(extraLinks({ app: emptyAppShowcase(), links })).toEqual(links);
  });
});
