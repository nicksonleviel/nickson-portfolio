import { buildHref } from "@/lib/i18n/routes";
import type { Locale } from "@/lib/validation/content";

/**
 * The public address of the site, with no trailing slash. Search engines need
 * absolute URLs, so everything in sitemap, canonical and sharing tags is built from this.
 *
 * Order: NEXT_PUBLIC_SITE_URL, then the production domain Vercel provides, then localhost.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fall through to the next option when the value is not a valid URL.
    }
  }
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export function absoluteUrl(path: string): string {
  return `${getSiteUrl()}${path === "/" ? "" : path}` || getSiteUrl();
}

/** Absolute public URL of a page in one language. */
export function pageUrl(locale: Locale, path: string): string {
  const href = buildHref("public", locale, path);
  return href === "/" ? getSiteUrl() : `${getSiteUrl()}${href}`;
}
