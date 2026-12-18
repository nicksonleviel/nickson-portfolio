import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { SESSION_COOKIE } from "./lib/auth/constants";

const intl = createMiddleware(routing);

const prototype = process.env.CONTENT_SOURCE === "mock" && process.env.NODE_ENV !== "production";
const firebaseConfigured = ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "ADMIN_UID"].every(
  (name) => !!process.env[name]?.trim(),
);

/** Pages that look different per focus. Their focus versions are in app/(public)/[locale]/focus/[focus]. */
const FOCUS_PAGES = ["/", "/projects", "/about"];
const FOCUS_ID = /^(?=.{1,80}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Serves "/?focus=ios" from the prerendered focus page. The address in the browser does not change. */
function publicSite(request: NextRequest) {
  const response = intl(request);
  if (response.headers.has("location")) return response;

  const { pathname, searchParams } = request.nextUrl;
  const locale = /^\/id(?=\/|$)/.test(pathname) ? "id" : "en";
  const path = pathname.replace(/^\/(en|id)(?=\/|$)/, "") || "/";
  const focus = searchParams.get("focus") ?? "";

  let target: string;
  // The internal address is not a page of its own: "/focus" does not exist, so this answers 404.
  if (path.startsWith("/focus/")) target = `/${locale}/focus`;
  else if (FOCUS_PAGES.includes(path) && FOCUS_ID.test(focus)) target = `/${locale}/focus/${focus}${path === "/" ? "" : path}`;
  else return response;

  const url = request.nextUrl.clone();
  url.pathname = target;
  const rewritten = NextResponse.rewrite(url);
  // Keep what next-intl added, except its own routing decision.
  response.headers.forEach((value, name) => {
    if (name !== "x-middleware-rewrite" && name !== "x-middleware-next") rewritten.headers.set(name, value);
  });
  return rewritten;
}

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
  return publicSite(request);
}

export const config = {
  // Skip api, Next internals, the generated tab and home screen icons (/icon, /apple-icon) and
  // files with an extension. /admin is handled above.
  matcher: "/((?!api|_next|_vercel|icon|apple-icon|.*\\..*).*)",
};
