import type { SeoPage } from "@/lib/validation/content";

/** What a page view is attributed to. Everything else is rejected, so the counters cannot be filled with junk keys. */
export type ViewTarget = { page: SeoPage; slug?: string };

const FIXED: Record<string, SeoPage> = {
  "": "home",
  "/projects": "projects",
  "/about": "about",
  "/contact": "contact",
  "/cv": "resume",
  // The CV page used to be at /resume. Visits that still arrive there count for the same page.
  "/resume": "resume",
};

/** The public path each counter represents, for the admin report. */
export const PAGE_PATHS: Record<SeoPage, string> = { home: "/", projects: "/projects", about: "/about", contact: "/contact", resume: "/cv" };

/**
 * Turns a browser path into a counter. Query strings and fragments are dropped,
 * the "/en" or "/id" language prefix is removed (both languages count together), and the
 * admin area is never accepted. Returns null for anything that is not a public page.
 */
export function resolveView(rawPath: string): ViewTarget | null {
  if (typeof rawPath !== "string" || rawPath.length > 200 || !rawPath.startsWith("/")) return null;
  let path = rawPath.split(/[?#]/)[0].replace(/\/+$/, "");
  path = path.replace(/^\/(en|id)(?=\/|$)/, "");
  if (path === "/admin" || path.startsWith("/admin/") || path.startsWith("/api")) return null;

  if (path in FIXED) return { page: FIXED[path] };
  const project = /^\/projects\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);
  if (project && project[1].length <= 80) return { page: "projects", slug: project[1] };
  return null;
}
