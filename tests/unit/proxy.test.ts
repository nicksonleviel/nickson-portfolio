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
