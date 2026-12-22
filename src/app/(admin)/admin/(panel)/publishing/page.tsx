import { loadAdminData } from "@/lib/auth/admin-data";
import { validateForPublish } from "@/services/publishing";
import { PageHeading } from "@/components/admin/ui";
import { PublishingPanel } from "@/features/publishing/publishing-panel";

export const metadata = { title: "Publishing" };

export default async function PublishingPage() {
  const { draft, changes, versions, version } = await loadAdminData();

  const lines: string[] = [];
  if (changes.profile) lines.push("Profile changed");
  if (changes.siteConfig) lines.push("Site settings, appearance or CV changed");
  const pn = Object.values(changes.projects).filter((s) => s === "new").length;
  const pm = Object.values(changes.projects).filter((s) => s === "modified").length;
  if (pn) lines.push(`${pn} new project(s)`);
  if (pm) lines.push(`${pm} modified project(s)`);
  if (changes.removedProjects) lines.push(`${changes.removedProjects} project(s) removed`);
  if (changes.experience) lines.push("Experience changed");
  if (changes.education) lines.push("Education changed");
  if (changes.skills) lines.push("Skills changed");
  if (changes.certifications) lines.push("Certifications and awards changed");

  return (
    <>
      <PageHeading
        title="Publishing"
        description="Review draft changes, publish a new version, or restore an earlier one. Visitors only ever see the live version."
      />
      <PublishingPanel
        changeLines={lines}
        total={changes.total}
        issues={validateForPublish(draft)}
        versions={versions}
        activeVersion={version?.number ?? null}
      />
    </>
  );
}
