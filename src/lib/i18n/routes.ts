import type { Locale } from "@/lib/validation/content";

/**
 * Public routes are served at "/" (en) and "/id" (id).
 * The admin draft preview mirrors them under "/admin/preview/{locale}".
 */
export type RouteBase = "public" | "preview";

export function buildHref(base: RouteBase, locale: Locale, path: string = "/"): string {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  if (base === "preview") return `/admin/preview/${locale}${clean}`;
  if (locale === "en") return clean === "" ? "/" : clean;
  return `/id${clean}`;
}

/** Path of the current page without the locale or preview prefix. */
export function stripLocale(base: RouteBase, pathname: string): string {
  let p = pathname;
  if (base === "preview") p = p.replace(/^\/admin\/preview\/(en|id)/, "");
  // English is served without a prefix, but prerendered pages see their internal "/en" path.
  // The same goes for "/?focus=ios", which is prerendered as "/en/focus/ios" (see src/proxy.ts).
  else p = p.replace(/^\/(en|id)(?=\/|$)/, "").replace(/^\/focus\/[^/]+/, "");
  return p === "" ? "/" : p;
}

export const NAV_ITEMS = [
  { key: "home", path: "/" },
  { key: "projects", path: "/projects" },
  { key: "about", path: "/about" },
  { key: "resume", path: "/resume" },
  { key: "contact", path: "/contact" },
] as const;
export type NavKey = (typeof NAV_ITEMS)[number]["key"];
