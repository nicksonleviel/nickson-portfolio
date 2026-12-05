import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo/metadata";
import { getPublishedContent } from "@/services/published";
import { NotPublished, ResumeView } from "@/components/public/views/simple-views";

export async function generateMetadata({ params }: PageProps<"/[locale]/resume">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const published = await getPublishedContent();
  if (!published) return { robots: { index: false } };
  return pageMetadata(published.content, locale, "resume");
}

export default async function ResumePage({ params }: PageProps<"/[locale]/resume">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const published = await getPublishedContent();
  if (!published) return <NotPublished locale={locale} />;
  return <ResumeView content={published.content} locale={locale} base="public" />;
}
