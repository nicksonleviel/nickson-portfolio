import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getT } from "@/i18n/messages";
import { getPublishedContent } from "@/services/published";
import { AboutView } from "@/components/public/views/about-view";
import { NotPublished } from "@/components/public/views/simple-views";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  return { title: getT(locale, "nav")("about") };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const published = await getPublishedContent();
  if (!published) return <NotPublished locale={locale} />;
  return <AboutView content={published.content} locale={locale} base="public" />;
}
