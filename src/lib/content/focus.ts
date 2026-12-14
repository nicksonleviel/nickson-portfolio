import { hasText } from "@/lib/i18n/localize";
import type { ContentSnapshot } from "@/lib/validation/content";

/** Stable sort: matching entries first, nothing removed. `order` is rewritten because the views sort by it. */
function matchingFirst<T extends { order: number }>(list: T[], matches: (item: T) => boolean): T[] {
  const sorted = [...list].sort((a, b) => a.order - b.order);
  return [...sorted.filter(matches), ...sorted.filter((x) => !matches(x))].map((x, order) => ({ ...x, order }));
}

/**
 * The same content, arranged for one focus: its hero text, and its projects and
 * skills first. Everything else moves down and stays visible. An unknown focus
 * returns the content unchanged, so an old link still shows the normal site.
 */
export function applyFocus(content: ContentSnapshot, focusId: string | undefined): ContentSnapshot {
  const focus = content.siteConfig.focuses.find((f) => f.id === focusId);
  if (!focus) return content;
  const { profile } = content;
  const tagged = (x: { focuses: string[] }) => x.focuses.includes(focus.id);
  return {
    ...content,
    profile: {
      ...profile,
      title: hasText(focus.title) ? focus.title : profile.title,
      subtitle: hasText(focus.subtitle) ? focus.subtitle : profile.subtitle,
      intro: hasText(focus.intro) ? focus.intro : profile.intro,
    },
    projects: matchingFirst(content.projects, tagged),
    skills: matchingFirst(
      content.skills.map((c) => ({ ...c, skills: [...c.skills.filter(tagged), ...c.skills.filter((s) => !tagged(s))] })),
      (c) => c.skills.some(tagged),
    ),
  };
}

/** The focus in a page's query string, for pages rendered per request (the admin preview). */
export function focusFrom(searchParams: Record<string, string | string[] | undefined>): string | undefined {
  return typeof searchParams.focus === "string" ? searchParams.focus : undefined;
}
