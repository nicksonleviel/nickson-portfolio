import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { themeAttributes } from "@/lib/theme/attributes";
import { DEFAULT_APPEARANCE } from "@/lib/theme/presets";
import { loc } from "@/lib/i18n/localize";
import { getPublishedContent } from "@/services/published";
import { MotionProvider } from "@/components/shared/reveal";
import { PublicShell } from "@/components/public/public-shell";
import { MODE_INIT_SCRIPT } from "@/components/public/theme-toggle";
import "../../globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const published = await getPublishedContent();
  if (!published) return { title: "Portfolio", robots: { index: false } };
  const { siteConfig } = published.content;
  return {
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
    <html lang={locale} suppressHydrationWarning {...attrs} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        {appearance.allowVisitorToggle && <script dangerouslySetInnerHTML={{ __html: MODE_INIT_SCRIPT }} />}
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
