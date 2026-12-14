import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { fontVariables } from "@/lib/fonts";
import { themeAttributes } from "@/lib/theme/attributes";
import { DEFAULT_APPEARANCE } from "@/lib/theme/presets";
import { loc } from "@/lib/i18n/localize";
import { getSiteUrl } from "@/lib/seo/site";
import { getPublishedContent } from "@/services/published";
import { MotionProvider } from "@/components/shared/reveal";
import { PublicShell } from "@/components/public/public-shell";
import { MODE_INIT_SCRIPT } from "@/components/public/theme-toggle";
import "../../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const published = await getPublishedContent();
  if (!published) return { metadataBase: new URL(getSiteUrl()), title: "Portfolio", robots: { index: false } };
  const { siteConfig } = published.content;
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: siteConfig.siteName, template: siteConfig.seo.titleTemplate || "%s" },
    description: loc(siteConfig.seo.description, locale) || undefined,
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const published = await getPublishedContent();
  const content = published?.content ?? null;
  const appearance = content?.siteConfig.appearance ?? DEFAULT_APPEARANCE;
  const attrs = themeAttributes(appearance);
  const year = published ? new Date(published.version.createdAt).getUTCFullYear() : 0;

  return (
    <html data-scroll-behavior="smooth" lang={locale} suppressHydrationWarning {...attrs} className={`${fontVariables} h-full antialiased`}>
      <head>
        {appearance.allowVisitorToggle && <script dangerouslySetInnerHTML={{ __html: MODE_INIT_SCRIPT }} />}
        {/* Scroll reveals need JavaScript. Without it, show everything. */}
        <noscript>
          <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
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
