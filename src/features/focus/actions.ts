"use server";

import { z } from "zod";
import { runAdminAction } from "@/lib/actions";
import { focusSchema } from "@/lib/validation/content";

const focusesSchema = z
  .array(focusSchema)
  .max(12)
  .refine((list) => new Set(list.map((f) => f.id)).size === list.length, "Each focus needs a unique link code")
  .refine((list) => list.every((f) => f.name.en.trim().length > 0), "Every focus needs an English name");

export async function saveFocusesAction(input: unknown) {
  return runAdminAction(focusesSchema, input, async (focuses, repo) => {
    const draft = await repo.getDraft();
    await repo.saveSiteConfig({ ...draft.siteConfig, focuses: focuses.map((f, order) => ({ ...f, order })) });
  });
}
