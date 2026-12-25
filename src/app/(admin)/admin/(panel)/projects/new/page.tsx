import { loadAdminData } from "@/lib/auth/admin-data";
import { emptySeoEntry } from "@/lib/content/defaults";
import { uid } from "@/lib/utils";
import { emptyAppShowcase, type Project } from "@/lib/validation/content";
import { PageHeading } from "@/components/admin/ui";
import { ProjectEditor } from "@/features/projects/project-editor";

export const metadata = { title: "New project" };

export default async function NewProjectPage({ searchParams }: PageProps<"/admin/projects/new">) {
  const sp = await searchParams;
  const side = sp.type === "side";
  const { media, draft } = await loadAdminData();
  const categories = [...draft.siteConfig.categories].sort((a, b) => a.order - b.order);
  const empty = { en: "", id: "" };
  const blank: Project = {
    id: uid("prj"),
    slug: "",
    visibility: "hidden",
    featured: false,
    order: draft.projects.length,
    type: side ? "side" : "project",
    category: (side && categories.find((c) => c.id === "side-projects")?.id) || categories[0]?.id || "",
    technologies: [],
    technologiesLabel: { en: "", id: "" },
    year: null,
    title: empty,
    summary: empty,
    role: empty,
    links: [],
    seo: emptySeoEntry(),
    thumbnail: null,
    sections: [],
    focuses: [],
    app: emptyAppShowcase(),
    highlights: [],
    outcomes: empty,
  };
  return (
    <>
      <PageHeading
        title={side ? "New side project" : "New project"}
        description="Starts hidden. Make it visible and publish when it is ready."
      />
      <ProjectEditor initial={blank} isNew media={media} categories={categories} focuses={draft.siteConfig.focuses} />
    </>
  );
}
