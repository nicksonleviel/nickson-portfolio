import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { AppearanceForm } from "@/features/appearance/appearance-form";

export const metadata = { title: "Appearance" };

export default async function AppearancePage() {
  const { draft } = await loadAdminData();
  return (
    <>
      <PageHeading
        title="Appearance"
        description="Presets, accent color, light and dark mode, and background effects. Saved to the draft and previewable before publishing."
      />
      <AppearanceForm initial={draft.siteConfig.appearance} />
    </>
  );
}
