import Link from "next/link";
import { Plus } from "lucide-react";
import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { ProjectsTable } from "@/features/projects/projects-table";

export const metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const { draft, changes } = await loadAdminData();
  return (
    <>
      <PageHeading
        title="Projects"
        description="Create, order and feature projects. Changes apply to the draft and go live only when you publish."
        actions={
          <Button asChild>
            <Link href="/admin/projects/new">
              <Plus />
              New project
            </Link>
          </Button>
        }
      />
      <ProjectsTable projects={draft.projects} states={changes.projects} />
    </>
  );
}
