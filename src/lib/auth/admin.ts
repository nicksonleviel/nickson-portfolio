import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getContentSource } from "@/lib/env";
import { getAdminUid } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/action-result";
export type { ActionResult };

/**
 * ADMIN AUTHORIZATION BOUNDARY.
 *
 * Every admin page, server action and route handler calls through this module.
 *
 * - firestore: requires a valid Firebase session cookie whose uid equals ADMIN_UID.
 * - mock (development only): no authentication, for UI work on sample data.
 * - unconfigured: nobody is authorized.
 */
export type AuthState = "authorized" | "signed-out" | "mock" | "unconfigured";

export async function getAuthState(): Promise<AuthState> {
  await connection(); // authorization depends on the request: never prerender
  const source = getContentSource();
  if (source === "mock") return "mock";
  if (source === "unconfigured") return "unconfigured";
  return (await getAdminUid()) ? "authorized" : "signed-out";
}

async function isAuthorized(): Promise<boolean> {
  const state = await getAuthState();
  return state === "authorized" || state === "mock";
}

/** For pages and layouts. Signed-out visitors go to the login page; unconfigured sites answer 404. */
export async function requireAdmin(): Promise<void> {
  const state = await getAuthState();
  if (state === "authorized" || state === "mock") return;
  if (state === "signed-out") redirect("/admin/login");
  notFound();
}

/** For server actions and route handlers: returns an error instead of throwing. */
export async function assertAdminAction(): Promise<ActionResult | null> {
  if (await isAuthorized()) return null;
  return { ok: false, error: "Your session has expired. Sign in again." };
}

/** Identifier recorded with publish and rollback events. The prototype has no real identity. */
export async function currentAdminId(): Promise<string> {
  return (await getAdminUid()) ?? "prototype";
}
