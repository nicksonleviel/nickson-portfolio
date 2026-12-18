import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { SkillsEditor } from "@/features/career/skills-editor";
import { LanguagesEditor } from "@/features/career/languages-editor";

export const metadata = { title: "Skills" };

export default async function SkillsPage() {
  const { draft } = await loadAdminData();
  return (
    <>
      <PageHeading
        title="Skills"
        description="Group skills into categories, put them in order, and choose which appear on the homepage. Languages are listed below. Only what you add is shown."
      />
      <SkillsEditor initial={draft.skills} focuses={draft.siteConfig.focuses} />
      <LanguagesEditor initial={draft.profile.languages} />
    </>
  );
}
