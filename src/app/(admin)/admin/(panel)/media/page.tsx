import { loadAdminData } from "@/lib/auth/admin-data";
import { mediaUsage, type MediaUsage } from "@/services/media";
import { PageHeading } from "@/components/admin/ui";
import { getUploadMode } from "@/lib/cloudinary/config";
import { MediaLibrary } from "@/features/media/media-library";

export const metadata = { title: "Media library" };

export default async function MediaPage() {
  const { repo, draft, published, media, versions } = await loadAdminData();
  const history = (await Promise.all(versions.map((v) => repo.getVersion(v.id))))
    .filter((v): v is NonNullable<typeof v> => !!v)
    .map((v) => v.content);

  const usage: Record<string, MediaUsage> = {};
  for (const a of media) usage[a.id] = mediaUsage(a.id, draft, published, history);

  return (
    <>
      <PageHeading
        title="Media library"
        description="Upload and manage images and videos. Assets used by draft or published content cannot be deleted."
      />
      <MediaLibrary assets={media} usage={usage} mode={getUploadMode()} />
    </>
  );
}
