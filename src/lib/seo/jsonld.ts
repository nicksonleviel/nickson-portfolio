import { withTransform } from "@/lib/cloudinary/urls";
import { hasText, loc } from "@/lib/i18n/localize";
import type { ContentSnapshot, Locale, Project } from "@/lib/validation/content";
import { getSiteUrl, pageUrl } from "./site";

/**
 * Structured data: a machine-readable summary of the page that search engines
 * can use for rich results. Only facts you entered are included. Email and
 * phone are deliberately left out so scrapers cannot harvest them.
 */

const sharedImage = (url: string) => (url.startsWith("http") ? withTransform(url, "f_jpg,q_auto,w_1200,c_limit") : undefined);

/** Describes you. Returns null until a name exists. */
export function personJsonLd(content: ContentSnapshot, locale: Locale) {
  const { profile } = content;
  const name = profile.fullName.trim();
  if (!name) return null;
  const jobTitle = loc(profile.title, locale).trim();
  const portrait = profile.showPortrait && profile.portrait ? sharedImage(profile.portrait.url) : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    ...(jobTitle ? { jobTitle } : {}),
    url: pageUrl(locale, "/"),
    ...(portrait ? { image: portrait } : {}),
    ...(hasText(profile.intro) ? { description: loc(profile.intro, locale) } : {}),
    ...(profile.social.length > 0 ? { sameAs: profile.social.map((s) => s.url) } : {}),
  };
}

/** Describes one project as a creative work made by you. */
export function projectJsonLd(content: ContentSnapshot, locale: Locale, project: Project) {
  const author = content.profile.fullName.trim();
  const image = project.thumbnail ? sharedImage(project.thumbnail.url) : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: loc(project.title, locale),
    url: pageUrl(locale, `/projects/${project.slug}`),
    inLanguage: locale,
    ...(loc(project.summary, locale) ? { description: loc(project.summary, locale) } : {}),
    ...(image ? { image } : {}),
    ...(project.year ? { dateCreated: String(project.year) } : {}),
    ...(project.technologies.length > 0 ? { keywords: project.technologies.join(", ") } : {}),
    ...(author ? { author: { "@type": "Person", name: author, url: getSiteUrl() } } : {}),
  };
}
