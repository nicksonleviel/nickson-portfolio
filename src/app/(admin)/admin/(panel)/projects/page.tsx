import Link from "next/link";
import { Plus } from "lucide-react";
import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading, Panel } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { CategoriesManager } from "@/features/projects/categories-manager";
import { ProjectsTable } from "@/features/projects/projects-table";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const { draft, changes } = await loadAdminData();
  const categories = [...draft.siteConfig.categories].sort((a, b) => a.order - b.order);
  const usage: Record<string, number> = {};
  for (const p of draft.projects) usage[p.category] = (usage[p.category] ?? 0) + 1;
  return (
    <>
      <PageHeading
        title="Projects"
        description="Create, order and feature projects. Changes apply to the draft and go live only when you publish. Smaller experiments live under Side projects."
        actions={
          <Button asChild>
            <Link href="/admin/projects/new">
              <Plus />
              New project
            </Link>
          </Button>
        }
      />
      <ProjectsTable
        kind="project"
        // Every project, side projects too, in the order the site shows them: so they can be placed among each other.
        projects={[...draft.projects].sort((a, b) => a.order - b.order)}
        states={changes.projects}
        categories={categories}
      />
      <Panel
        className="mt-10"
        title="Categories"
        description="Used by the filter on the public gallery. A category appears there only when it has a published project."
      >
        <CategoriesManager categories={categories} usage={usage} />
      </Panel>
    </>
  );
}
