import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { getPublishedContent } from "@/services/published";
import { HomeView } from "@/components/public/views/home-view";
import { NotPublished } from "@/components/public/views/simple-views";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const published = await getPublishedContent();
  if (!published) return <NotPublished locale={locale} />;
  return <HomeView content={published.content} locale={locale} base="public" />;
}
