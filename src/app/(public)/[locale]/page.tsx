import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { JsonLd } from "@/components/shared/json-ld";
import { personJsonLd } from "@/lib/seo/jsonld";
import { pageMetadata } from "@/lib/seo/metadata";
import { getPublishedContent } from "@/services/published";
import { HomeView } from "@/components/public/views/home-view";
import { NotPublished } from "@/components/public/views/simple-views";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const published = await getPublishedContent();
  if (!published) return { robots: { index: false } };
  return pageMetadata(published.content, locale, "home");
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const published = await getPublishedContent();
  if (!published) return <NotPublished locale={locale} />;
  return (
    <>
      <JsonLd data={personJsonLd(published.content, locale)} />
      <HomeView content={published.content} locale={locale} base="public" />
    </>
  );
}
