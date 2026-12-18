import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { hasContactMethods } from "@/components/public/contact-methods";
import { publicProjects } from "@/components/public/public-projects";
import { resumeFor } from "@/lib/content/resume";
import { pageUrl } from "@/lib/seo/site";
import { LOCALES } from "@/lib/validation/content";
import { getPublishedContent } from "@/services/published";

/**
 * Lists every public page in both languages so search engines can find them.
 * Only published content appears. Pages that are hidden or not configured
 * (no contact details, no resume) are left out, matching the navigation.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Read at request time so a new publish shows up immediately.
  await connection();
  const published = await getPublishedContent();
  if (!published) return [];

  const { content, version } = published;
  const paths = ["/", "/projects", "/about"];
  if (hasContactMethods(content.profile)) paths.push("/contact");
  if (resumeFor(content.siteConfig, "en")) paths.push("/resume");
  for (const project of publicProjects(content)) paths.push(`/projects/${project.slug}`);

  const lastModified = new Date(version.createdAt);
  // Indonesian pages are left out when the administrator does not offer them.
  const locales = content.siteConfig.appearance.showIndonesian ? LOCALES : (["en"] as const);
  return paths.flatMap((path) =>
    locales.map((locale) => ({
      url: pageUrl(locale, path),
      lastModified,
      alternates: { languages: Object.fromEntries(locales.map((l) => [l, pageUrl(l, path)])) },
    })),
  );
}
