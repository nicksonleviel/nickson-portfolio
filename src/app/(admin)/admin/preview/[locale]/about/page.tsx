import { loadPreview } from "@/lib/auth/preview";
import { applyFocus, focusFrom } from "@/lib/content/focus";
import { AboutView } from "@/components/public/views/about-view";

export default async function PreviewAbout({ params, searchParams }: PageProps<"/admin/preview/[locale]/about">) {
  const { locale, content } = await loadPreview((await params).locale);
  const focus = focusFrom(await searchParams);
  return <AboutView content={applyFocus(content, focus)} locale={locale} base="preview" />;
}
