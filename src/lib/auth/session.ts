import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { adminAuth } from "@/lib/firebase/admin";
import { getFirebaseAdminEnv } from "@/lib/env";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./constants";

/**
 * Server-managed admin session.
 *
 * The browser holds only an HttpOnly session cookie. Every privileged
 * operation calls getAdminUid(), which verifies the cookie with Firebase
 * (including revocation) and compares the uid with the provisioned ADMIN_UID.
 * Nothing the client sends is trusted for authorization.
 */

/** The administrator's uid when the request carries a valid admin session, otherwise null. */
export const getAdminUid = cache(async (): Promise<string | null> => {
  const env = getFirebaseAdminEnv();
  if (!env) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const decoded = await adminAuth().verifySessionCookie(token, true);
    return decoded.uid === env.adminUid ? decoded.uid : null;
  } catch {
    // Expired, revoked, malformed or from another project: all mean "not signed in".
    return null;
  }
});

export type SessionResult =
  | { ok: true; cookie: string; maxAgeSeconds: number }
  | { ok: false; status: 401 | 403 | 503 };

/** Verifies a fresh Firebase ID token and, only for the administrator, creates a session cookie. */
export async function createAdminSession(idToken: string): Promise<SessionResult> {
  const env = getFirebaseAdminEnv();
  if (!env) return { ok: false, status: 503 };
  try {
    // checkRevoked: a token from a signed-out or revoked session is rejected.
    const decoded = await adminAuth().verifyIdToken(idToken, true);
    if (decoded.uid !== env.adminUid) return { ok: false, status: 403 };
    const cookie = await adminAuth().createSessionCookie(idToken, { expiresIn: SESSION_MAX_AGE_SECONDS * 1000 });
    return { ok: true, cookie, maxAgeSeconds: SESSION_MAX_AGE_SECONDS };
  } catch {
    return { ok: false, status: 401 };
  }
}

/** Invalidates every session of the administrator, on every device. */
export async function revokeAdminSessions(cookieValue: string | undefined): Promise<void> {
  const env = getFirebaseAdminEnv();
  if (!env || !cookieValue) return;
  try {
    const decoded = await adminAuth().verifySessionCookie(cookieValue, false);
    if (decoded.uid === env.adminUid) await adminAuth().revokeRefreshTokens(decoded.uid);
  } catch {
    // Nothing valid to revoke. The cookie is cleared by the caller regardless.
  }
}
