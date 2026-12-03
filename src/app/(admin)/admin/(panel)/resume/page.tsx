import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { getUploadMode } from "@/lib/cloudinary/config";
import { ResumeManager } from "@/features/media/resume-manager";

export const metadata = { title: "Resume" };

export default async function ResumePage() {
  const { draft, published } = await loadAdminData();
  return (
    <>
      <PageHeading title="Resume" description="Upload a PDF, preview it, and publish it. The public download always points to the published file. The download button stays hidden until a resume is published." />
      <div className="space-y-6">
        <ResumeManager
          slot="en"
          mode={getUploadMode()}
          title="Resume (English)"
          description="Shown to English visitors, and to Indonesian visitors when there is no Indonesian version."
          draft={draft.siteConfig.resume}
          published={published?.siteConfig.resume ?? null}
        />
        <ResumeManager
          slot="id"
          mode={getUploadMode()}
          title="Resume (Indonesian)"
          description="Optional. Indonesian visitors receive this file when it is published."
          draft={draft.siteConfig.resumeId}
          published={published?.siteConfig.resumeId ?? null}
        />
      </div>
    </>
  );
}
