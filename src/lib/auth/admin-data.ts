import "server-only";
import { requireAdmin } from "@/lib/auth/admin";
import { getRepositories } from "@/repositories";
import { summarizeChanges } from "@/services/publishing";

/**
 * Every admin page loads its data through here. Authorization runs first and
 * independently of the layout (layouts do not guard pages in the App Router).
 */
export async function loadAdminData() {
  await requireAdmin();
  const repo = await getRepositories();
  const [draft, publishedContent, media, versions] = await Promise.all([
    repo.getDraft(),
    repo.getPublished(),
    repo.listMedia(),
    repo.listVersions(),
  ]);
  const published = publishedContent?.content ?? null;
  return {
    repo,
    draft,
    published,
    version: publishedContent?.version ?? null,
    media,
    versions,
    changes: summarizeChanges(draft, published),
  };
}
