import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { isSameOrigin } from "@/lib/auth/origin";
import { createAdminSession, revokeAdminSessions } from "@/lib/auth/session";

const bodySchema = z.object({ idToken: z.string().min(20).max(8192) });

const noStore = { "Cache-Control": "no-store" };

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  // Strict: the cookie is never sent on cross-site requests.
  sameSite: "strict" as const,
  path: "/",
};

/** Exchanges a Firebase ID token for a server-managed session cookie. Administrator only. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400, headers: noStore });

  const session = await createAdminSession(parsed.data.idToken);
  if (!session.ok) {
    const error = session.status === 403 ? "This account is not authorized." : session.status === 503 ? "Sign-in is not configured." : "Sign-in failed.";
    return NextResponse.json({ error }, { status: session.status, headers: noStore });
  }

  const response = NextResponse.json({ ok: true }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE, session.cookie, { ...cookieBase, maxAge: session.maxAgeSeconds });
  return response;
}

/** Signs out: revokes the administrator's refresh tokens and clears the cookie. */
export async function DELETE(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore });

  await revokeAdminSessions(request.cookies.get(SESSION_COOKIE)?.value);
  const response = NextResponse.json({ ok: true }, { headers: noStore });
  response.cookies.set(SESSION_COOKIE, "", { ...cookieBase, maxAge: 0 });
  return response;
}
