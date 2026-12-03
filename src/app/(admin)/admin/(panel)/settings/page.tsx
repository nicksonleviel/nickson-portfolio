import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { SettingsForm } from "@/features/profile/settings-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { draft } = await loadAdminData();
  const { siteName, privacy, analyticsEnabled } = draft.siteConfig;
  return (
    <>
      <PageHeading title="Settings" description="Website name, analytics and privacy. Search metadata lives under SEO. Social links and contact details live under Profile." />
      <SettingsForm initial={{ siteName, privacy, analyticsEnabled }} />
    </>
  );
}
