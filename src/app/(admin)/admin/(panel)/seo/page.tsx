import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { SeoForm } from "@/features/seo/seo-form";

export const metadata = { title: "SEO" };

export default async function SeoPage() {
  const { draft, media } = await loadAdminData();
  return (
    <>
      <PageHeading
        title="SEO"
        description="Search and social previews in English and Indonesian. Project-specific metadata is edited on each project's SEO tab."
      />
      <SeoForm initial={draft.siteConfig.seo} media={media} />
    </>
  );
}
