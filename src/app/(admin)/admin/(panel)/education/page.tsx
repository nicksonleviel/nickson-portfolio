import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { EducationManager } from "@/features/career/career-forms";

export const metadata = { title: "Education" };

export default async function EducationPage() {
  const { draft } = await loadAdminData();
  return (
    <>
      <PageHeading title="Education" description="Schools, programs and achievements, ordered as they should appear." />
      <EducationManager entries={draft.education} />
    </>
  );
}
