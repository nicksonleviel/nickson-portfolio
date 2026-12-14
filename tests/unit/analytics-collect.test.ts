import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import type { PublishedContent } from "@/lib/validation/content";

const recordView = vi.fn();
const recordLinkView = vi.fn();
const getPublishedContent = vi.fn<() => Promise<PublishedContent | null>>();
vi.mock("@/repositories", () => ({ getAnalyticsWriter: async () => ({ recordView, recordLinkView }) }));
vi.mock("@/services/published", () => ({ getPublishedContent: () => getPublishedContent() }));

import { POST } from "@/app/api/analytics/collect/route";
import { rateLimited } from "@/lib/analytics/guards";

const ORIGIN = "https://site.test";
const BROWSER = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
let client = 0;

function view(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new NextRequest(`${ORIGIN}/api/analytics/collect`, {
      method: "POST",
      // A new address per request, so the rate limit does not leak between tests.
      headers: { origin: ORIGIN, "user-agent": BROWSER, "x-forwarded-for": `10.0.0.${++client}`, ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

function published(change: (c: PublishedContent["content"]) => void = () => {}): PublishedContent {
  const content = createFixtureSnapshot();
  change(content);
  return { version: { id: "v1", number: 1, createdAt: "2026-01-01T00:00:00.000Z", note: "", projectCount: 1 }, content };
}

beforeEach(() => {
  recordView.mockReset();
  recordLinkView.mockReset();
  getPublishedContent.mockReset().mockResolvedValue(published());
});

describe("POST /api/analytics/collect", () => {
  it("counts a page and a published project", async () => {
    expect((await view({ path: "/about" })).status).toBe(204);
    expect(recordView).toHaveBeenLastCalledWith({ page: "about" });
    await view({ path: "/projects/sample-ios-app" });
    expect(recordView).toHaveBeenLastCalledWith({ page: "projects", slug: "sample-ios-app" });
  });

  it("adds to an application link only when the visitor came through one", async () => {
    await view({ path: "/" });
    expect(recordLinkView).not.toHaveBeenCalled();
    await view({ path: "/", ref: "k7f3qd", visit: true });
    expect(recordLinkView).toHaveBeenLastCalledWith("k7f3qd", { visit: true, slug: undefined });
    await view({ path: "/projects/sample-ios-app", ref: "k7f3qd" });
    expect(recordLinkView).toHaveBeenLastCalledWith("k7f3qd", { visit: false, slug: "sample-ios-app" });
  });

  it.each(["../x", "a b", "A".repeat(60), "x", 5, { a: 1 }])("still counts the page when the code is %j", async (ref) => {
    expect((await view({ path: "/about", ref, visit: "yes" })).status).toBe(204);
    expect(recordView).toHaveBeenCalledWith({ page: "about" });
    expect(recordLinkView).not.toHaveBeenCalled();
  });

  it("does not count a link for visitors who opted out, or for pages that do not exist", async () => {
    await view({ path: "/", ref: "k7f3qd", visit: true }, { dnt: "1" });
    await view({ path: "/projects/does-not-exist", ref: "k7f3qd", visit: true });
    getPublishedContent.mockResolvedValue(published((c) => (c.siteConfig.analyticsEnabled = false)));
    await view({ path: "/", ref: "k7f3qd", visit: true });
    expect(recordLinkView).not.toHaveBeenCalled();
  });

  it("rejects another origin", async () => {
    expect((await view({ path: "/" }, { origin: "https://evil.test" })).status).toBe(403);
    expect(recordView).not.toHaveBeenCalled();
  });

  it.each([{}, { path: "" }, { path: 5 }, { path: "/".repeat(300) }, "not json", "x".repeat(2000)])("rejects an invalid body", async (body) => {
    expect((await view(body)).status).toBe(400);
    expect(recordView).not.toHaveBeenCalled();
  });

  it.each([
    ["Do Not Track", { dnt: "1" }],
    ["Global Privacy Control", { "sec-gpc": "1" }],
    ["a crawler", { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" }],
    ["a script", { "user-agent": "curl/8.0.1-release" }],
  ])("silently ignores %s", async (_name, headers) => {
    expect((await view({ path: "/" }, headers)).status).toBe(204);
    expect(recordView).not.toHaveBeenCalled();
  });

  it("ignores admin pages, unknown projects and hidden projects", async () => {
    getPublishedContent.mockResolvedValue(published((c) => (c.projects[0].visibility = "hidden")));
    for (const path of ["/admin", "/projects/does-not-exist", "/projects/sample-ios-app"]) expect((await view({ path })).status).toBe(204);
    expect(recordView).not.toHaveBeenCalled();
  });

  it("ignores everything when analytics is off or nothing is published", async () => {
    getPublishedContent.mockResolvedValue(published((c) => (c.siteConfig.analyticsEnabled = false)));
    await view({ path: "/" });
    getPublishedContent.mockResolvedValue(null);
    await view({ path: "/" });
    expect(recordView).not.toHaveBeenCalled();
  });
});

describe("rateLimited", () => {
  it("allows 40 events a minute per client, then recovers", () => {
    const allowed = Array.from({ length: 41 }, () => !rateLimited("client-a", 1_000));
    expect(allowed.filter(Boolean)).toHaveLength(40);
    expect(rateLimited("client-b", 1_000)).toBe(false);
    expect(rateLimited("client-a", 61_001)).toBe(false);
  });
});
