import { loadAdminData } from "@/lib/auth/admin-data";
import { uid } from "@/lib/utils";
import type { Project } from "@/lib/validation/content";
import { PageHeading } from "@/components/admin/ui";
import { ProjectEditor } from "@/features/projects/project-editor";

export const metadata = { title: "New project" };

export default async function NewProjectPage() {
  const { media, draft } = await loadAdminData();
  const empty = { en: "", id: "" };
  const blank: Project = {
    id: uid("prj"),
    slug: "",
    visibility: "hidden",
    featured: false,
    order: draft.projects.length,
    category: "ios",
    technologies: [],
    year: null,
    title: empty,
    summary: empty,
    thumbnail: null,
    sections: [],
  };
  return (
    <>
      <PageHeading title="New project" description="Starts hidden. Make it visible and publish when it is ready." />
      <ProjectEditor initial={blank} isNew media={media} />
    </>
  );
}
