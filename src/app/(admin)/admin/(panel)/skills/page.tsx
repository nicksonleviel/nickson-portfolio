import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { SkillsEditor } from "@/features/career/skills-editor";

export const metadata = { title: "Skills" };

export default async function SkillsPage() {
  const { draft } = await loadAdminData();
  return (
    <>
      <PageHeading
        title="Skills"
        description="Group skills into categories and control which appear on the homepage. Only skills you add are shown."
      />
      <SkillsEditor initial={draft.skills} focuses={draft.siteConfig.focuses} />
    </>
  );
}
