"use server";

import { runAdminAction } from "@/lib/actions";
import { appearanceSchema, profileSchema, siteConfigSchema } from "@/lib/validation/content";

export async function saveProfileAction(input: unknown) {
  return runAdminAction(profileSchema, input, async (profile, repo) => {
    // Languages are edited on the Skills page. The profile form may hold an older copy, so the draft's stays.
    const draft = await repo.getDraft();
    await repo.saveProfile({ ...profile, languages: draft.profile.languages });
  });
}

export async function saveAppearanceAction(input: unknown) {
  return runAdminAction(appearanceSchema, input, async (appearance, repo) => {
    const draft = await repo.getDraft();
    await repo.saveSiteConfig({ ...draft.siteConfig, appearance });
  });
}

const settingsSchema = siteConfigSchema.pick({ siteName: true, privacy: true, analyticsEnabled: true });

export async function saveSettingsAction(input: unknown) {
  return runAdminAction(settingsSchema, input, async (s, repo) => {
    const draft = await repo.getDraft();
    await repo.saveSiteConfig({ ...draft.siteConfig, ...s });
  });
}
