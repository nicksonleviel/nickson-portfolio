import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { JsonLd } from "@/components/shared/json-ld";
import { projectJsonLd } from "@/lib/seo/jsonld";
import { projectMetadata } from "@/lib/seo/metadata";
import { getPublishedContent } from "@/services/published";
import { ProjectView } from "@/components/public/views/project-view";
import { NotPublished } from "@/components/public/views/simple-views";

/**
 * Cache Components needs at least one sample param. Published slugs are
 * prerendered. When nothing is published the sentinel "_" is used: it is not a
 * valid slug (see slugSchema), so it can never collide with real content and
 * always resolves to the 404 page. Other slugs render on first request.
 */
export async function generateStaticParams() {
  const published = await getPublishedContent();
  const slugs = published?.content.projects.filter((p) => p.visibility === "visible").map((p) => p.slug) ?? [];
  return (slugs.length > 0 ? slugs : ["_"]).map((slug) => ({ slug }));
}

// Slugs not known at build time resolve (or 404) on first request. Wrapping the lookup in
// Suspense would make that 404 always stream with a 200 status, so navigation to a brand-new
// slug is allowed to block instead. Published slugs are prerendered and unaffected.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/projects/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const published = await getPublishedContent();
  const project = published?.content.projects.find((p) => p.slug === slug && p.visibility === "visible");
  if (!published || !project) return {};
  return projectMetadata(published.content, locale, project);
}

export default async function ProjectPage({ params }: PageProps<"/[locale]/projects/[slug]">) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const published = await getPublishedContent();
  if (!published) return <NotPublished locale={locale} />;
  // Only visible projects exist publicly: hidden slugs return a real 404, never a draft.
  const project = published.content.projects.find((p) => p.slug === slug && p.visibility === "visible");
  if (!project) notFound();
  return (
    <>
      <JsonLd data={projectJsonLd(published.content, locale, project)} />
      <ProjectView project={project} content={published.content} locale={locale} base="public" />
    </>
  );
}
