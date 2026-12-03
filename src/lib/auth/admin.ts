import "server-only";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isPrototypeMode } from "@/lib/env";
export type { ActionResult } from "@/lib/action-result";

/**
 * ADMIN AUTHORIZATION BOUNDARY.
 *
 * Phase 1 (prototype): admin screens work only when CONTENT_SOURCE=mock in a
 * non-production process. There is NO real authentication here and none is
 * simulated. In every production build, requireAdmin() returns 404 and
 * assertAdminAction() refuses, so the admin area is unreachable.
 *
 * Phase 2 replaces the body of these two functions with Firebase session
 * cookie verification plus the admin custom claim. Every page, server action
 * and route handler already calls through this boundary.
 */
async function isAuthorized(): Promise<boolean> {
  await connection(); // authorization depends on the request: never prerender
  return isPrototypeMode();
}

/** For pages and layouts: renders the 404 page when unauthorized. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAuthorized())) notFound();
}

import type { ActionResult } from "@/lib/action-result";

/** For server actions and route handlers: returns an error instead of throwing. */
export async function assertAdminAction(): Promise<ActionResult | null> {
  if (await isAuthorized()) return null;
  return { ok: false, error: "Not authorized." };
}
