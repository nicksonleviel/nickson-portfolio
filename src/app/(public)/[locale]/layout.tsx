import type { Metadata, Viewport } from "next";
import { notFound, redirect } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { themeAttributes } from "@/lib/theme/attributes";
import { DEFAULT_APPEARANCE } from "@/lib/theme/presets";
import { resolveTokens } from "@/lib/theme/derive";
import { loc } from "@/lib/i18n/localize";
import { getSiteUrl } from "@/lib/seo/site";
import { getPublishedContent } from "@/services/published";
import { MotionProvider } from "@/components/shared/reveal";
import { PublicShell } from "@/components/public/public-shell";
import { SavedMode } from "@/components/public/theme-toggle";
import { SavedContrast } from "@/components/public/contrast";
import { IntroScript } from "@/components/public/site-intro";
import "../../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const published = await getPublishedContent();
  if (!published) return { metadataBase: new URL(getSiteUrl()), title: "Portfolio", robots: { index: false } };
  const { siteConfig, profile } = published.content;
  const author = profile.fullName.trim() || siteConfig.siteName;
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: siteConfig.siteName, template: siteConfig.seo.titleTemplate || "%s" },
    description: loc(siteConfig.seo.description, locale) || undefined,
    applicationName: siteConfig.siteName,
    authors: author ? [{ name: author, url: getSiteUrl() }] : undefined,
    creator: author || undefined,
    // Phone numbers in the text stay plain text unless they are real links.
    formatDetection: { telephone: false, email: false, address: false },
    appleWebApp: { title: siteConfig.siteName, statusBarStyle: "black-translucent" },
  };
}

/** Browser chrome follows the site's colors in both modes. */
export async function generateViewport(): Promise<Viewport> {
  const appearance = (await getPublishedContent())?.content.siteConfig.appearance ?? DEFAULT_APPEARANCE;
  const dark = resolveTokens({ ...appearance, mode: "dark" }).background;
  const light = resolveTokens({ ...appearance, mode: "light" }).background;
  return {
    themeColor: appearance.allowVisitorToggle
      ? [
          { media: "(prefers-color-scheme: dark)", color: dark },
          { media: "(prefers-color-scheme: light)", color: light },
        ]
      : appearance.mode === "dark"
        ? dark
        : light,
    colorScheme: appearance.allowVisitorToggle ? "dark light" : appearance.mode,
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const published = await getPublishedContent();
  const content = published?.content ?? null;
  const appearance = content?.siteConfig.appearance ?? DEFAULT_APPEARANCE;
  // No Indonesian version: old /id links go to the English home page. Temporary (307), so
  // turning Indonesian back on works at once, also for browsers that saw the redirect.
  if (locale === "id" && content && !appearance.showIndonesian) redirect("/");
  const attrs = themeAttributes(appearance);
  const year = published ? new Date(published.version.createdAt).getUTCFullYear() : 0;

  return (
    <html data-scroll-behavior="smooth" lang={locale} suppressHydrationWarning {...attrs} className={`${fontVariables} h-full antialiased`}>
      <head>
        {appearance.allowVisitorToggle && <SavedMode />}
        <SavedContrast />
        {content && appearance.motion !== "off" && <IntroScript />}
        {/* Scroll reveals and image fades need JavaScript. Without it, show everything. */}
        <noscript>
          <style>{"[data-reveal],img[data-fade]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
      </head>
      <body className="min-h-full">
        <MotionProvider>
          {content ? (
            <PublicShell content={content} locale={locale} base="public" year={year}>
              {children}
            </PublicShell>
          ) : (
            <main>{children}</main>
          )}
        </MotionProvider>
      </body>
    </html>
  );
}
