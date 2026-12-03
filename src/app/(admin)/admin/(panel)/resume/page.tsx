import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { ResumeManager } from "@/features/media/resume-manager";

export const metadata = { title: "Resume" };

export default async function ResumePage() {
  const { draft, published } = await loadAdminData();
  return (
    <>
      <PageHeading title="Resume" description="Upload a PDF, preview it, and publish it. The public download always points to the published file." />
      <ResumeManager draft={draft.siteConfig.resume} published={published?.siteConfig.resume ?? null} />
    </>
  );
}
