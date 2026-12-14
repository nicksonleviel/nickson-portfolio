import type { Metadata } from "next";
import { focusParams, loadFocusPage } from "@/lib/content/focus-route";
import { pageMetadata } from "@/lib/seo/metadata";
import { JsonLd } from "@/components/shared/json-ld";
import { personJsonLd } from "@/lib/seo/jsonld";
import { HomeView } from "@/components/public/views/home-view";
import { NotPublished } from "@/components/public/views/simple-views";

export const generateStaticParams = focusParams;

// A focus published after the last build renders on its first visit, like a new project page.
export const instant = false;

type Props = PageProps<"/[locale]/focus/[focus]">;

/** The normal page's metadata, so search engines treat every focus as that one page. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { original, locale } = await loadFocusPage(params);
  return original ? pageMetadata(original, locale, "home") : { robots: { index: false } };
}

export default async function FocusHomePage({ params }: Props) {
  const { original, content, locale, focus } = await loadFocusPage(params);
  if (!original || !content) return <NotPublished locale={locale} />;
  return (
    <>
      <JsonLd data={personJsonLd(original, locale)} />
      <HomeView content={content} locale={locale} focus={focus} base="public" />
    </>
  );
}
