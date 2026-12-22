import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import { contentSnapshotSchema, type ContentSnapshot, type PublishedContent } from "@/lib/validation/content";

const getPublishedContent = vi.fn<() => Promise<PublishedContent | null>>();
vi.mock("@/services/published", () => ({ getPublishedContent: () => getPublishedContent() }));

import { GET } from "@/app/api/v1/content/route";

const KEY = "k".repeat(43);
const get = (query = "", headers: Record<string, string> = { authorization: `Bearer ${KEY}` }) => GET(new NextRequest(`https://site.test/api/v1/content${query}`, { headers }));

function publish(content: ContentSnapshot) {
  getPublishedContent.mockResolvedValue({ version: { id: "v7", number: 7, createdAt: "2026-01-01T00:00:00.000Z", note: "PRIVATE NOTE", projectCount: 1 }, content });
}

beforeEach(() => {
  vi.stubEnv("CONTENT_API_KEY", KEY);
  getPublishedContent.mockReset();
  publish(createFixtureSnapshot());
});

describe("access", () => {
  it.each([
    ["no key", {}],
    ["a wrong key", { authorization: `Bearer ${"x".repeat(43)}` }],
    ["part of the key", { authorization: `Bearer ${KEY.slice(0, -1)}` }],
    ["an empty key", { authorization: "Bearer " }],
    ["another scheme", { authorization: `Basic ${KEY}` }],
    ["an admin cookie", { cookie: "admin_session=x" }],
  ])("is refused with %s", async (_name, headers) => {
    const response = await get("", headers as Record<string, string>);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Missing or wrong API key" });
    expect(getPublishedContent).not.toHaveBeenCalled();
  });

  it("does not accept the key in the address", async () => {
    expect((await get(`?key=${KEY}`, {})).status).toBe(401);
  });

  it.each(["", "   ", "short-key"])("is off when the configured key is %j", async (key) => {
    vi.stubEnv("CONTENT_API_KEY", key);
    expect((await get("", { authorization: `Bearer ${key}` })).status).toBe(404);
    expect((await get("", {})).status).toBe(404);
    expect(getPublishedContent).not.toHaveBeenCalled();
  });
});

describe("response", () => {
  it("is never stored by shared caches, and answers 304 when nothing changed", async () => {
    const first = await get();
    expect(first.status).toBe(200);
    expect(first.headers.get("cache-control")).toBe("private, no-cache");
    const etag = first.headers.get("etag")!;
    const headers = { authorization: `Bearer ${KEY}` };
    for (const tag of [etag, `W/${etag}`]) {
      const again = await get("", { ...headers, "if-none-match": tag });
      expect([again.status, await again.text()]).toEqual([304, ""]);
    }
    expect((await get("?locale=id", { ...headers, "if-none-match": etag })).status).toBe(200);
    expect((await get("", { "if-none-match": etag })).status).toBe(401);
  });

  it("uses the requested language and falls back to English", async () => {
    const en = await (await get()).json();
    const id = await (await get("?locale=id")).json();
    expect(en.projects[0].title).toBe("Sample iOS App");
    expect(id.projects[0].title).toBe("Contoh Aplikasi iOS");
    expect(id.projects[0].url).toMatch(/\/id\/projects\/sample-ios-app$/);
    expect(id.projects[1].summary).toBe(en.projects[1].summary);
    expect((await get("?locale=fr")).status).toBe(400);
  });

  it("says so when nothing is published", async () => {
    getPublishedContent.mockResolvedValue(null);
    expect((await get()).status).toBe(503);
  });

  it("leaves out everything visitors cannot see", async () => {
    const content = createFixtureSnapshot();
    const secret = (name: string) => ({ en: `SECRET ${name}`, id: "" });
    content.projects[1] = { ...content.projects[1], visibility: "hidden", title: secret("project") };
    content.projects[0].sections[0] = { ...content.projects[0].sections[0], hidden: true, title: secret("section") };
    content.projects[0].seo.title = secret("seo");
    content.projects[0].focuses = ["ios", "deleted-focus"];
    content.profile.availability = { enabled: false, text: secret("availability") };
    content.profile.statusBadge = { ...content.profile.statusBadge, enabled: false, text: secret("status") };
    content.profile.portrait = { id: "p", type: "image", url: "https://res.cloudinary.com/demo/image/upload/SECRET.png", alt: secret("portrait") };
    content.profile.showPortrait = false;
    publish(content);
    const text = await (await get()).text();
    expect(text).not.toMatch(/SECRET|PRIVATE NOTE|deleted-focus/);
    expect(JSON.parse(text).projects[0].focuses).toEqual(["ios"]);
  });

  // Apps decode this shape. If it fails because a field was removed or renamed, add it back or start /api/v2.
  it("keeps its fields", async () => {
    publish(contentSnapshotSchema.parse(JSON.parse(readFileSync("tests/fixtures/published-content-v2.json", "utf8"))));
    const body = await (await get()).json();
    const keys = (o: object) => Object.keys(o).sort().join(" ");
    expect(keys(body)).toBe("certifications education experience focuses locale profile projects publishedAt resume skills version");
    expect(keys(body.profile)).toBe("availability bio email intro location name phone portrait social status subtitle title");
    expect(keys(body.projects[0])).toBe("app category featured focuses highlights id links outcomes role sections slug summary technologies thumbnail title type url year");
    expect(keys(body.projects[0].app)).toBe("appStoreUrl demoVideo device icon screenshots testFlightUrl");
    expect(keys(body.projects[0].app.demoVideo)).toBe("alt durationSeconds height posterUrl url width");
    expect(keys(body.projects[0].app.screenshots[0])).toBe("alt height url width");
    expect(keys(body.experience[0])).toBe("current employmentType endDate highlights id location organization role startDate technologies");
    expect(keys(body.education[0])).toBe("achievements current degree description endDate field id institution startDate");
    expect(keys(body.skills[0])).toBe("description id name skills");
    expect(keys(body.skills[0].skills[0])).toBe("focuses id level name");

    const blocks = Object.fromEntries(
      body.projects.flatMap((p: { sections: { blocks: { type: string }[] }[] }) => p.sections.flatMap((s) => s.blocks)).map((b: { type: string }) => [b.type, keys(b)]),
    );
    expect(blocks).toEqual({
      text: "markdown type",
      code: "caption code language type",
      metrics: "items type",
      links: "items type",
      images: "caption images type",
      video: "caption type video",
    });
  });
});
