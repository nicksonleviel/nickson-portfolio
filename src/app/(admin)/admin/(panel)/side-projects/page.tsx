import Link from "next/link";
import { Plus } from "lucide-react";
import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { ProjectsTable } from "@/features/projects/projects-table";

export const metadata = { title: "Side projects" };

export default async function SideProjectsPage() {
  const { draft, changes } = await loadAdminData();
  const categories = [...draft.siteConfig.categories].sort((a, b) => a.order - b.order);
  return (
    <>
      <PageHeading
        title="Side projects"
        description="Smaller projects and experiments. They use the same editor and appear in the same public gallery, in their own category."
        actions={
          <Button asChild>
            <Link href="/admin/projects/new?type=side">
              <Plus />
              New side project
            </Link>
          </Button>
        }
      />
      <ProjectsTable
        kind="side"
        projects={draft.projects.filter((p) => p.type === "side")}
        states={changes.projects}
        categories={categories}
      />
    </>
  );
}
