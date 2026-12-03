import { loadPreview } from "@/lib/auth/preview";
import { ProjectsView } from "@/components/public/views/projects-view";

export default async function PreviewProjects({ params }: PageProps<"/admin/preview/[locale]/projects">) {
  const { locale, content } = await loadPreview((await params).locale);
  return <ProjectsView content={content} locale={locale} base="preview" />;
}
