import { notFound } from "next/navigation";
import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { ProjectEditor } from "@/features/projects/project-editor";

export const metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { id } = await params;
  const { draft, media } = await loadAdminData();
  const project = draft.projects.find((p) => p.id === id);
  if (!project) notFound();
  return (
    <>
      <PageHeading title={project.title.en || "Untitled project"} description="Edit details and the case study. Save to update the draft." />
      <ProjectEditor
        key={project.id}
        initial={project}
        isNew={false}
        media={media}
        categories={[...draft.siteConfig.categories].sort((a, b) => a.order - b.order)}
        focuses={draft.siteConfig.focuses}
      />
    </>
  );
}
