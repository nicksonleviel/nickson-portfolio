import { loadPreview } from "@/lib/auth/preview";
import { applyFocus, focusFrom } from "@/lib/content/focus";
import { ProjectsView } from "@/components/public/views/projects-view";

export default async function PreviewProjects({ params, searchParams }: PageProps<"/admin/preview/[locale]/projects">) {
  const { locale, content } = await loadPreview((await params).locale);
  const focus = focusFrom(await searchParams);
  return <ProjectsView content={applyFocus(content, focus)} locale={locale} base="preview" />;
}
