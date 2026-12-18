import type { Metadata } from "next";
import { getT } from "@/i18n/messages";
import { withTransform } from "@/lib/cloudinary/urls";
import { hasText, loc, paragraphs } from "@/lib/i18n/localize";
import { appStoreId, type ContentSnapshot, type Locale, type MediaRef, type Project, type SeoEntry, type SeoPage } from "@/lib/validation/content";
import { pageUrl } from "./site";

/**
 * Builds the search and sharing metadata for each public page.
 *
 * Every value follows the same order: what you typed on the SEO page (or the
 * project's SEO tab), then a value generated from your content, then the
 * site-wide default. Nothing is invented.
 */

const clip = (text: string, max = 160) => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}\u2026`;
};

/** A 1200x630 version of an image, the size social networks expect. */
function shareImage(media: MediaRef, locale: Locale) {
  const url = media.url.startsWith("http") ? withTransform(media.url, "f_jpg,q_auto,w_1200,h_630,c_fill") : null;
  return url ? [{ url, width: 1200, height: 630, alt: loc(media.alt, locale) || undefined }] : undefined;
}

function build(opts: {
  locale: Locale;
  path: string;
  title: string | { absolute: string };
  plainTitle: string;
  description: string;
  seo: SeoEntry;
  image?: MediaRef | null;
  siteName: string;
  canonicalOverride?: string;
  /** False when the site has no Indonesian version: no alternate language is advertised. */
  indonesian: boolean;
}): Metadata {
  const { locale, path, seo } = opts;
  const canonical = seo.canonicalUrl || opts.canonicalOverride || pageUrl(locale, path);
  const images = opts.image ? shareImage(opts.image, locale) : undefined;
  return {
    title: opts.title,
    description: opts.description || undefined,
    alternates: {
      canonical,
      languages: opts.indonesian ? { en: pageUrl("en", path), id: pageUrl("id", path), "x-default": pageUrl("en", path) } : { en: pageUrl("en", path) },
    },
    openGraph: {
      type: "website",
      url: canonical,
      title: opts.plainTitle,
      description: opts.description || undefined,
      siteName: opts.siteName || undefined,
      locale: locale === "id" ? "id_ID" : "en_US",
      alternateLocale: !opts.indonesian ? undefined : locale === "id" ? ["en_US"] : ["id_ID"],
      // Without an uploaded image the key stays out, so the generated opengraph-image.tsx is used.
      ...(images && { images }),
    },
    twitter: {
      // There is always a large image: the uploaded one, or the generated preview (X falls back to og:image).
      card: "summary_large_image",
      title: opts.plainTitle,
      description: opts.description || undefined,
      ...(images && { images: images.map((i) => i.url) }),
    },
  };
}

/**
 * What the browser tab shows. A title typed on the SEO page wins. Otherwise the home page
 * shows the site name, and the other pages name their owner: "Nickson's Projects", "About Nickson".
 * Empty when there is no name to use, so the caller falls back to the page name.
 */
function tabTitle(page: SeoPage, custom: string, siteName: string, firstName: string, locale: Locale): string {
  if (custom) return custom;
  if (page === "home") return siteName;
  return firstName ? getT(locale, "pageTitles")(page, { name: firstName }) : "";
}

const PAGE_PATH: Record<SeoPage, string> = { home: "/", projects: "/projects", about: "/about", contact: "/contact", resume: "/resume" };

/** Metadata for one of the five fixed pages. */
export function pageMetadata(content: ContentSnapshot, locale: Locale, page: SeoPage): Metadata {
  const { profile, siteConfig } = content;
  const seo = siteConfig.seo.pages[page];
  const siteDescription = loc(siteConfig.seo.description, locale);
  const name = profile.fullName.trim();
  const firstName = name.split(/\s+/)[0] ?? "";
  const title = loc(profile.title, locale).trim();

  const generatedTitle =
    page === "home" ? [name, title].filter(Boolean).join(" - ") || siteConfig.siteName : page === "resume" ? getT(locale, "resume")("title") : getT(locale, "nav")(page);
  const customTitle = loc(seo.title, locale).trim();

  let generatedDescription = "";
  if (page === "home") generatedDescription = hasText(profile.intro) ? loc(profile.intro, locale) : loc(profile.subtitle, locale);
  if (page === "about" && hasText(profile.bio)) generatedDescription = paragraphs(loc(profile.bio, locale))[0] ?? "";
  const description = clip(loc(seo.description, locale).trim() || generatedDescription || siteDescription);

  const tab = tabTitle(page, customTitle, siteConfig.siteName.trim(), firstName, locale);
  // Link previews of the home page keep "name - title", which says more than the site name. Other pages share the tab's title.
  const plainTitle = customTitle || (page === "home" ? generatedTitle : tab || generatedTitle);
  return build({
    locale,
    path: PAGE_PATH[page],
    // The home page's tab shows the site name, without a suffix. Link previews keep the longer
    // "name - title" (plainTitle), which says more to someone who has not opened the site yet.
    title: tab ? { absolute: tab } : page === "home" ? { absolute: plainTitle } : plainTitle,
    plainTitle,
    description,
    seo,
    image: siteConfig.seo.ogImage,
    siteName: siteConfig.siteName,
    indonesian: siteConfig.appearance.showIndonesian,
  });
}

/** Metadata for one project page. */
export function projectMetadata(content: ContentSnapshot, locale: Locale, project: Project): Metadata {
  const { siteConfig } = content;
  const customTitle = loc(project.seo.title, locale).trim();
  const plainTitle = customTitle || loc(project.title, locale);
  const description = clip(loc(project.seo.description, locale).trim() || loc(project.summary, locale) || loc(siteConfig.seo.description, locale));
  const appId = appStoreId(project.app.appStoreUrl);
  const metadata = build({
    locale,
    path: `/projects/${project.slug}`,
    title: plainTitle,
    plainTitle,
    description,
    seo: project.seo,
    image: project.thumbnail ?? siteConfig.seo.ogImage,
    siteName: siteConfig.siteName,
    indonesian: siteConfig.appearance.showIndonesian,
  });
  // Safari on iPhone and iPad shows Apple's Smart App Banner for this tag. TestFlight has no equivalent.
  return appId ? { ...metadata, itunes: { appId } } : metadata;
}
