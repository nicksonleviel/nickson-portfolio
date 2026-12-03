import { loadPreview } from "@/lib/auth/preview";
import { AboutView } from "@/components/public/views/about-view";

export default async function PreviewAbout({ params }: PageProps<"/admin/preview/[locale]/about">) {
  const { locale, content } = await loadPreview((await params).locale);
  return <AboutView content={content} locale={locale} base="preview" />;
}
