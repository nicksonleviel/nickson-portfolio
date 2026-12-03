import { loadPreview } from "@/lib/auth/preview";
import { HomeView } from "@/components/public/views/home-view";

export default async function PreviewHome({ params }: PageProps<"/admin/preview/[locale]">) {
  const { locale, content } = await loadPreview((await params).locale);
  return <HomeView content={content} locale={locale} base="preview" />;
}
