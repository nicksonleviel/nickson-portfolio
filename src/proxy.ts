import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { SESSION_COOKIE } from "./lib/auth/constants";

const intl = createMiddleware(routing);

const prototype = process.env.CONTENT_SOURCE === "mock" && process.env.NODE_ENV !== "production";
const firebaseConfigured = ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "ADMIN_UID"].every(
  (name) => !!process.env[name]?.trim(),
);

/**
 * Admin gate. This is an OPTIMISTIC check only: it looks for the presence of
 * the session cookie so signed-out visitors are redirected early. It does NOT
 * verify the session. Pages, server actions and route handlers verify the
 * session with Firebase on the server, independently of this file.
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (prototype) return NextResponse.next();
    // Without Firebase there is nothing to sign in to. Development still gets the
    // login page so it can explain which variables are missing.
    if (!firebaseConfigured) {
      const devLogin = pathname === "/admin/login" && process.env.NODE_ENV !== "production";
      return devLogin ? NextResponse.next() : new NextResponse("Not found", { status: 404 });
    }
    if (pathname !== "/admin/login" && !request.cookies.has(SESSION_COOKIE)) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
    return NextResponse.next();
  }
  return intl(request);
}

export const config = {
  // Skip api, Next internals and files with an extension. /admin is handled above.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
