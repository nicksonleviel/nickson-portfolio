import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo/metadata";
import { getPublishedContent } from "@/services/published";
import { AboutView } from "@/components/public/views/about-view";
import { JsonLd } from "@/components/shared/json-ld";
import { personJsonLd } from "@/lib/seo/jsonld";
import { NotPublished } from "@/components/public/views/simple-views";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const published = await getPublishedContent();
  if (!published) return { robots: { index: false } };
  return pageMetadata(published.content, locale, "about");
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const published = await getPublishedContent();
  if (!published) return <NotPublished locale={locale} />;
  return (
    <>
      <JsonLd data={personJsonLd(published.content, locale)} />
      <AboutView content={published.content} locale={locale} base="public" />
    </>
  );
}
