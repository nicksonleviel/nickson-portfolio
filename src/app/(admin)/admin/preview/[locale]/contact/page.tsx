import { loadPreview } from "@/lib/auth/preview";
import { ContactView } from "@/components/public/views/simple-views";

export default async function PreviewContact({ params }: PageProps<"/admin/preview/[locale]/contact">) {
  const { locale, content } = await loadPreview((await params).locale);
  return <ContactView content={content} locale={locale} base="preview" />;
}
