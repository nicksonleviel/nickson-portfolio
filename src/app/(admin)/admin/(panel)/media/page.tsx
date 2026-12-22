import { loadAdminData } from "@/lib/auth/admin-data";
import { mediaPlaces, mediaUsage, type MediaUsage } from "@/services/media";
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
  const places: Record<string, string[]> = {};
  for (const a of media) {
    usage[a.id] = mediaUsage(a.id, draft, published, history);
    places[a.id] = [...new Set([...mediaPlaces(a.id, draft), ...(published ? mediaPlaces(a.id, published) : [])])];
  }

  return (
    <>
      <PageHeading
        title="Media library"
        description="Upload and manage images and videos. Deleting an asset also removes the file from Cloudinary. Assets still used by your draft or live site cannot be deleted until you remove them there."
      />
      <MediaLibrary assets={media} usage={usage} places={places} mode={getUploadMode()} />
    </>
  );
}
