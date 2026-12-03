import { notFound } from "next/navigation";
import { loadPreview } from "@/lib/auth/preview";
import { ProjectView } from "@/components/public/views/project-view";

export default async function PreviewProject({ params }: PageProps<"/admin/preview/[locale]/projects/[slug]">) {
  const { locale: localeParam, slug } = await params;
  const { locale, content } = await loadPreview(localeParam);
  // Preview mirrors what would be published: hidden projects stay hidden.
  const project = content.projects.find((p) => p.slug === slug && p.visibility === "visible");
  if (!project) notFound();
  return <ProjectView project={project} content={content} locale={locale} base="preview" />;
}
