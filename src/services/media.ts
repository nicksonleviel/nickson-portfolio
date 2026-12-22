import type { ContentSnapshot } from "@/lib/validation/content";

/** Collect every media id referenced anywhere in a snapshot. */
export function collectMediaIds(snapshot: ContentSnapshot): Set<string> {
  const ids = new Set<string>();
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === "object") {
      const o = node as Record<string, unknown>;
      if (typeof o.id === "string" && typeof o.url === "string" && (o.type === "image" || o.type === "video")) {
        ids.add(o.id);
      }
      Object.values(o).forEach(walk);
    }
  };
  walk(snapshot);
  return ids;
}

export type MediaUsage = { inDraft: boolean; inPublished: boolean; inHistory: boolean };

export function mediaUsage(
  id: string,
  draft: ContentSnapshot,
  published: ContentSnapshot | null,
  history: ContentSnapshot[],
): MediaUsage {
  return {
    inDraft: collectMediaIds(draft).has(id),
    inPublished: published ? collectMediaIds(published).has(id) : false,
    inHistory: history.some((s) => collectMediaIds(s).has(id)),
  };
}

/** Where a media id appears in a snapshot, in words for the admin: "Profile", "Project: NIOT". */
export function mediaPlaces(id: string, snapshot: ContentSnapshot): string[] {
  const has = (node: unknown) => collectMediaIds({ profile: node } as unknown as ContentSnapshot).has(id);
  const name = (text: { en?: string } | undefined, fallback: string) => text?.en?.trim() || fallback;
  const places: string[] = [];
  if (has(snapshot.profile)) places.push("Profile");
  const { seo, resume, resumeId, ...rest } = snapshot.siteConfig;
  if (has(seo)) places.push("SEO share image");
  if (has([resume, resumeId, rest])) places.push("Site settings");
  for (const p of snapshot.projects) if (has(p)) places.push(`Project: ${name(p.title, p.slug)}`);
  for (const c of snapshot.certifications) if (has(c)) places.push(`Certification: ${name(c.title, c.issuer)}`);
  for (const e of snapshot.experience) if (has(e)) places.push(`Experience: ${e.organization || "untitled"}`);
  for (const e of snapshot.education) if (has(e)) places.push(`Education: ${e.institution || "untitled"}`);
  return places;
}
