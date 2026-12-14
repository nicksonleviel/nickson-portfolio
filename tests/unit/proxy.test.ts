import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearFirebaseEnv, stubFirebaseEnv } from "../support/env";

/** proxy.ts reads the environment when it loads, so each test imports a fresh copy. */
async function visit(path: string, cookie?: string) {
  const { default: proxy } = await import("@/proxy");
  return proxy(new NextRequest(`https://site.test${path}`, { headers: cookie ? { cookie } : {} }));
}

beforeEach(() => vi.resetModules());

describe("admin gate", () => {
  it("sends visitors without a session cookie to the login page", async () => {
    stubFirebaseEnv();
    for (const path of ["/admin", "/admin/publishing", "/admin/preview/en"]) {
      expect((await visit(path)).headers.get("location")).toBe("https://site.test/admin/login");
    }
    expect((await visit("/admin/login")).headers.get("location")).toBeNull();
    expect((await visit("/admin", "admin_session=x")).headers.get("location")).toBeNull();
  });

  it("answers 404 in production when Firebase is not configured, even in sample mode", async () => {
    clearFirebaseEnv();
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CONTENT_SOURCE", "mock");
    expect((await visit("/admin")).status).toBe(404);
    expect((await visit("/admin/login")).status).toBe(404);
  });
});

describe("focus links", () => {
  const servedFrom = async (path: string) => {
    const target = (await visit(path)).headers.get("x-middleware-rewrite");
    return target && new URL(target).pathname;
  };

  it.each([
    ["/?focus=ios", "/en/focus/ios"],
    ["/?focus=ios&ref=k7f3qd", "/en/focus/ios"],
    ["/projects?focus=ios", "/en/focus/ios/projects"],
    ["/id?focus=ios", "/id/focus/ios"],
    ["/id/about?focus=software", "/id/focus/software/about"],
  ])("serves %s from %s", async (path, target) => {
    expect(await servedFrom(path)).toBe(target);
  });

  it("leaves other pages and malformed values on the normal page", async () => {
    expect(await servedFrom("/")).toBe("/en");
    expect(await servedFrom("/?ref=k7f3qd")).toBe("/en");
    expect(await servedFrom("/projects/my-app?focus=ios")).toBe("/en/projects/my-app");
    for (const bad of ["", "..%2Fadmin", "a/b", "UPPER", "x".repeat(90)]) expect(await servedFrom(`/?focus=${bad}`)).toBe("/en");
  });

  it("does not expose the internal address", async () => {
    expect(await servedFrom("/focus/ios")).toBe("/en/focus");
    expect(await servedFrom("/id/focus/ios/about")).toBe("/id/focus");
  });

  it("does not affect the admin", async () => {
    stubFirebaseEnv();
    expect((await visit("/admin?focus=ios")).headers.get("location")).toBe("https://site.test/admin/login");
  });
});
