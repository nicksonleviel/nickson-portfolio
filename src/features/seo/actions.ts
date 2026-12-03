"use server";

import { runAdminAction } from "@/lib/actions";
import { siteConfigSchema } from "@/lib/validation/content";

export async function saveSeoAction(input: unknown) {
  return runAdminAction(siteConfigSchema.shape.seo, input, async (seo, repo) => {
    const draft = await repo.getDraft();
    await repo.saveSiteConfig({ ...draft.siteConfig, seo });
  });
}
