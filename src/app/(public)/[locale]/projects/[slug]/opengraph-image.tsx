import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { loc } from "@/lib/i18n/localize";
import { categoryName } from "@/lib/i18n/categories";
import { ogCard, OG_SIZE } from "@/lib/seo/og-card";
import { getPublishedContent } from "@/services/published";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Project preview";

/** Link preview for a project without a thumbnail. Projects with one share their thumbnail instead. */
export default async function Image({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const content = (await getPublishedContent())?.content ?? null;
  const project = content?.projects.find((p) => p.slug === slug && p.visibility === "visible");
  if (!content || !project) return ogCard(content, { heading: content?.siteConfig.siteName || "Portfolio" });
  return ogCard(content, {
    eyebrow: categoryName(content.siteConfig.categories, project.category, locale),
    heading: loc(project.title, locale),
    detail: loc(project.summary, locale),
  });
}
