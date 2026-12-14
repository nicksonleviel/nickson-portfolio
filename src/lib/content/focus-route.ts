import "server-only";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getPublishedContent } from "@/services/published";
import { applyFocus } from "./focus";

/**
 * Shared by the pages under [locale]/focus/[focus]. Visitors never see that address:
 * src/proxy.ts serves these pages for "/?focus=ios", so each focus is prerendered
 * like the normal page instead of being built for every visit.
 */
export async function focusParams() {
  const published = await getPublishedContent();
  const ids = published?.content.siteConfig.focuses.map((f) => f.id) ?? [];
  // Cache Components needs at least one. "_" is not a valid focus id.
  return (ids.length > 0 ? ids : ["_"]).map((focus) => ({ focus }));
}

export async function loadFocusPage(params: Promise<{ locale: string; focus: string }>) {
  const { locale, focus } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const published = await getPublishedContent();
  return { locale, focus, original: published?.content ?? null, content: published ? applyFocus(published.content, focus) : null };
}
