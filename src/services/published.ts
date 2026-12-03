import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getPublishedReader } from "@/repositories";
import type { PublishedContent } from "@/lib/validation/content";

export const PUBLISHED_TAG = "published";

/**
 * The only way the public site reads content: the active published version.
 * Cached until publish or rollback calls updateTag(PUBLISHED_TAG).
 */
export async function getPublishedContent(): Promise<PublishedContent | null> {
  "use cache";
  cacheTag(PUBLISHED_TAG);
  cacheLife("max");
  const reader = await getPublishedReader();
  return reader.getPublished();
}
