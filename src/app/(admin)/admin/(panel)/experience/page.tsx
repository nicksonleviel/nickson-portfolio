import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { ExperienceManager } from "@/features/career/career-forms";

export const metadata = { title: "Experience" };

export default async function ExperiencePage() {
  const { draft } = await loadAdminData();
  return (
    <>
      <PageHeading
        title="Experience"
        description="Work experience and internships. Choose which entries appear on the homepage; the About page lists all of them."
      />
      <ExperienceManager entries={draft.experience} />
    </>
  );
}
