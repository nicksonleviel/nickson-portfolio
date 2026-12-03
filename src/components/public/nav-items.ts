import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { NAV_ITEMS, type NavKey } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { resumeFor } from "@/lib/content/resume";
import { hasContactMethods } from "./contact-methods";

/** Navigation entries that currently have something to show. */
export function visibleNav(content: ContentSnapshot, locale: Locale): { key: NavKey; label: string; path: string }[] {
  const t = getT(locale, "nav");
  return NAV_ITEMS.filter((i) => {
    if (i.key === "resume") return !!resumeFor(content.siteConfig, locale);
    if (i.key === "contact") return hasContactMethods(content.profile);
    return true;
  }).map((i) => ({ key: i.key, path: i.path, label: t(i.key) }));
}

export function monogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : (parts[0][1] ?? "");
  return (first + last).toUpperCase();
}
