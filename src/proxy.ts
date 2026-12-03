import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const intl = createMiddleware(routing);

/**
 * Admin is only reachable in the Phase 1 dev prototype (CONTENT_SOURCE=mock and
 * not a production build). Everywhere else it answers 404 before anything renders.
 * Phase 2 replaces this with an optimistic session-cookie check. This is a
 * kill switch, NOT authorization: pages and actions still verify on the server.
 */
const adminEnabled = process.env.CONTENT_SOURCE === "mock" && process.env.NODE_ENV !== "production";

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return adminEnabled ? NextResponse.next() : new NextResponse("Not found", { status: 404 });
  }

  return intl(request);
}

export const config = {
  // Skip api, Next internals and files with an extension. /admin is handled above.
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};
