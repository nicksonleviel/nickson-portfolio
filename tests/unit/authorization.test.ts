/// <reference types="vite/client" />
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_UID, clearFirebaseEnv, stubFirebaseEnv } from "../support/env";

/*
 * Only the outer edges are replaced: the Firebase SDK, the cookie jar and the
 * database. Everything between them is the real authorization code.
 */
const auth = { verifySessionCookie: vi.fn(), verifyIdToken: vi.fn(), createSessionCookie: vi.fn(), revokeRefreshTokens: vi.fn() };
const jar = new Map<string, string>();
const getRepositories = vi.fn();

vi.mock("@/lib/firebase/admin", () => ({ adminAuth: () => auth, adminDb: vi.fn() }));
vi.mock("@/repositories", () => ({ getRepositories: () => getRepositories() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) }) }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
  notFound: () => {
    throw new Error("not-found");
  },
}));

import { DELETE as signOut, POST as signIn } from "@/app/api/auth/session/route";
import { POST as signUpload } from "@/app/api/media/sign/route";
import { loadAdminData } from "@/lib/auth/admin-data";
import { getAuthState, requireAdmin } from "@/lib/auth/admin";
import { isSameOrigin } from "@/lib/auth/origin";
import { loadPreview } from "@/lib/auth/preview";
import { saveProfileAction } from "@/features/profile/actions";

const ORIGIN = "https://site.test";
const ID_TOKEN = "x".repeat(40);

const post = (path: string, body: unknown, headers: Record<string, string> = { origin: ORIGIN }) =>
  new NextRequest(`${ORIGIN}${path}`, { method: "POST", headers, body: JSON.stringify(body) });

function signedInAs(uid: string) {
  jar.set("admin_session", "cookie");
  auth.verifySessionCookie.mockResolvedValue({ uid });
}

beforeEach(() => {
  stubFirebaseEnv();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", ORIGIN);
  jar.clear();
  getRepositories.mockReset();
  for (const fn of Object.values(auth)) fn.mockReset();
});

describe("who is authorized", () => {
  it("accepts only the administrator, and checks for revoked sessions", async () => {
    signedInAs(ADMIN_UID);
    expect(await getAuthState()).toBe("authorized");
    expect(auth.verifySessionCookie).toHaveBeenCalledWith("cookie", true);
  });

  it("refuses no cookie, another Firebase user, and an invalid or revoked cookie", async () => {
    expect(await getAuthState()).toBe("signed-out");
    signedInAs("someone-else");
    expect(await getAuthState()).toBe("signed-out");
    auth.verifySessionCookie.mockRejectedValue(new Error("revoked"));
    expect(await getAuthState()).toBe("signed-out");
  });

  it("authorizes nobody when Firebase is not configured", async () => {
    clearFirebaseEnv();
    signedInAs(ADMIN_UID);
    expect(await getAuthState()).toBe("unconfigured");
    await expect(requireAdmin()).rejects.toThrow("not-found");
  });

  it("never allows the sign-in-free sample mode in production", async () => {
    vi.stubEnv("CONTENT_SOURCE", "mock");
    vi.stubEnv("NODE_ENV", "production");
    expect(await getAuthState()).toBe("signed-out");
    clearFirebaseEnv();
    vi.stubEnv("CONTENT_SOURCE", "mock");
    expect(await getAuthState()).toBe("unconfigured");
  });
});

describe("signed-out visitors", () => {
  it("cannot load admin pages or draft previews", async () => {
    await expect(loadAdminData()).rejects.toThrow("redirect:/admin/login");
    await expect(loadPreview("en")).rejects.toThrow("redirect:/admin/login");
    expect(getRepositories).not.toHaveBeenCalled();
  });

  // Finds every actions file, so a new action without an authorization check fails here.
  const modules = import.meta.glob<Record<string, (input: unknown) => Promise<{ ok: boolean; error?: string }>>>("../../src/features/*/actions.ts", { eager: true });
  const actions = Object.values(modules).flatMap((m) => Object.entries(m));

  it("finds the server actions", () => {
    expect(actions.map(([name]) => name)).toEqual(expect.arrayContaining(["publishAction", "rollbackAction", "discardDraftAction", "uploadMediaAction"]));
  });

  it.each(actions)("cannot run %s", async (_name, action) => {
    expect(await action(new FormData())).toEqual({ ok: false, error: "Your session has expired. Sign in again." });
    expect(getRepositories).not.toHaveBeenCalled();
  });

  it("cannot get an upload signature", async () => {
    expect((await signUpload(post("/api/media/sign", { kind: "image" }))).status).toBe(401);
  });
});

describe("server actions for the administrator", () => {
  beforeEach(() => signedInAs(ADMIN_UID));

  it("validates input before touching the database", async () => {
    const result = await saveProfileAction({ fullName: 5 });
    expect(result).toMatchObject({ ok: false, error: "Please fix the highlighted fields." });
    expect(getRepositories).not.toHaveBeenCalled();
  });

  it("does not leak internal error details", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { createFixtureSnapshot } = await import("@/dev/fixtures");
    getRepositories.mockResolvedValue({ saveProfile: vi.fn().mockRejectedValue(new Error("secret detail")) });
    expect(await saveProfileAction(createFixtureSnapshot().profile)).toEqual({ ok: false, error: "Something went wrong. Nothing was changed." });
  });
});

describe("/api/auth/session", () => {
  it("gives the administrator a protected cookie", async () => {
    auth.verifyIdToken.mockResolvedValue({ uid: ADMIN_UID });
    auth.createSessionCookie.mockResolvedValue("session-value");
    const response = await signIn(post("/api/auth/session", { idToken: ID_TOKEN }));
    expect(response.status).toBe(200);
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("admin_session=session-value");
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=strict/i);
  });

  it("refuses other users, bad tokens, bad input and other origins without a cookie", async () => {
    auth.verifyIdToken.mockResolvedValue({ uid: "someone-else" });
    const other = await signIn(post("/api/auth/session", { idToken: ID_TOKEN }));
    auth.verifyIdToken.mockRejectedValue(new Error("expired"));
    const bad = await signIn(post("/api/auth/session", { idToken: ID_TOKEN }));
    const invalid = await signIn(post("/api/auth/session", {}));
    const cross = await signIn(post("/api/auth/session", { idToken: ID_TOKEN }, { origin: "https://evil.test" }));
    expect([other, bad, invalid, cross].map((r) => r.status)).toEqual([403, 401, 400, 403]);
    for (const r of [other, bad, invalid, cross]) expect(r.headers.get("set-cookie")).toBeNull();
    expect(auth.createSessionCookie).not.toHaveBeenCalled();
  });

  it("revokes the session on sign-out", async () => {
    auth.verifySessionCookie.mockResolvedValue({ uid: ADMIN_UID });
    const request = new NextRequest(`${ORIGIN}/api/auth/session`, { method: "DELETE", headers: { origin: ORIGIN, cookie: "admin_session=cookie" } });
    const response = await signOut(request);
    expect(auth.revokeRefreshTokens).toHaveBeenCalledWith(ADMIN_UID);
    expect(response.headers.get("set-cookie")).toMatch(/admin_session=;.*Max-Age=0/i);
  });
});

describe("isSameOrigin", () => {
  const request = (headers: Record<string, string>) => new Request("https://deploy.test/api", { method: "POST", headers });

  it("accepts the request's own origin and the configured site", () => {
    expect(isSameOrigin(request({ origin: "https://deploy.test" }))).toBe(true);
    expect(isSameOrigin(request({ origin: ORIGIN }))).toBe(true);
    expect(isSameOrigin(request({ "sec-fetch-site": "same-origin" }))).toBe(true);
  });

  it("refuses other sites, look-alikes and requests that do not say where they came from", () => {
    expect(isSameOrigin(request({ origin: "https://site.test.evil.test" }))).toBe(false);
    expect(isSameOrigin(request({ origin: "null" }))).toBe(false);
    expect(isSameOrigin(request({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(request({}))).toBe(false);
  });
});
