import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { FocusManager } from "@/features/focus/focus-manager";

export const metadata = { title: "Focus views" };

export default async function FocusPage() {
  const { draft } = await loadAdminData();
  const focuses = [...draft.siteConfig.focuses].sort((a, b) => a.order - b.order);
  const skills = draft.skills.flatMap((c) => c.skills);
  const usage = Object.fromEntries(
    focuses.map((f) => [
      f.id,
      { projects: draft.projects.filter((p) => p.focuses.includes(f.id)).length, skills: skills.filter((s) => s.focuses.includes(f.id)).length },
    ]),
  );
  return (
    <>
      <PageHeading
        title="Focus views"
        description="One version of the site for each kind of role you apply for. Tag projects and skills with a focus in their own editors."
      />
      <FocusManager initial={focuses} usage={usage} />
    </>
  );
}
