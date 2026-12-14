import { loadPreview } from "@/lib/auth/preview";
import { applyFocus, focusFrom } from "@/lib/content/focus";
import { HomeView } from "@/components/public/views/home-view";

export default async function PreviewHome({ params, searchParams }: PageProps<"/admin/preview/[locale]">) {
  const { locale, content } = await loadPreview((await params).locale);
  const focus = focusFrom(await searchParams);
  return <HomeView content={applyFocus(content, focus)} focus={focus} locale={locale} base="preview" />;
}
