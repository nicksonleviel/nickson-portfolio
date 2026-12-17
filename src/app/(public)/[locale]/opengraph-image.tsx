import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { hasText, loc } from "@/lib/i18n/localize";
import { ogCard, OG_SIZE } from "@/lib/seo/og-card";
import { getPublishedContent } from "@/services/published";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Portfolio preview";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** Link preview for every page that has no share image of its own. */
export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = hasLocale(routing.locales, raw) ? raw : routing.defaultLocale;
  const content = (await getPublishedContent())?.content ?? null;
  const profile = content?.profile;
  return ogCard(content, {
    eyebrow: profile ? loc(profile.title, locale) : undefined,
    heading: profile?.fullName.trim() || content?.siteConfig.siteName || "Portfolio",
    detail: profile && hasText(profile.subtitle) ? loc(profile.subtitle, locale) : undefined,
  });
}
