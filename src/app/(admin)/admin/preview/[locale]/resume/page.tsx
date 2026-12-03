import { loadPreview } from "@/lib/auth/preview";
import { ResumeView } from "@/components/public/views/simple-views";

export default async function PreviewResume({ params }: PageProps<"/admin/preview/[locale]/resume">) {
  const { locale, content } = await loadPreview((await params).locale);
  return <ResumeView content={content} locale={locale} base="preview" />;
}
