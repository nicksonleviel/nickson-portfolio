import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { CertificationManager } from "@/features/career/career-forms";

export const metadata = { title: "Certifications" };

export default async function CertificationsPage() {
  const { draft, media } = await loadAdminData();
  return (
    <>
      <PageHeading title="Certifications and awards" description="Title, issuer and date, with an optional verification link and image." />
      <CertificationManager entries={draft.certifications} assets={media} />
    </>
  );
}
