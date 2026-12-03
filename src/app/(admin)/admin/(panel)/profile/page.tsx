import { loadAdminData } from "@/lib/auth/admin-data";
import { PageHeading } from "@/components/admin/ui";
import { ProfileForm } from "@/features/profile/profile-form";

export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const { draft, media } = await loadAdminData();
  return (
    <>
      <PageHeading
        title="Profile"
        description="Your name, title, introduction and contact details. Every public text field has English and Indonesian versions."
      />
      <ProfileForm initial={draft.profile} media={media} />
    </>
  );
}
