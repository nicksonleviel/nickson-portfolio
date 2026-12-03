import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { SettingsForm } from "@/features/profile/settings-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { draft } = await loadAdminData();
  const { siteName, seo, privacy, analyticsEnabled } = draft.siteConfig;
  return (
    <>
      <PageHeading title="Settings" description="Website name, SEO, analytics and privacy. Social links and contact details live under Profile." />
      <SettingsForm initial={{ siteName, seo, privacy, analyticsEnabled }} />
    </>
  );
}
