"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { ActionError, runAdminAction } from "@/lib/actions";
import { currentAdminId } from "@/lib/auth/admin";
import { contentSnapshotSchema } from "@/lib/validation/content";
import { PUBLISHED_TAG } from "@/services/published";
import { validateForPublish } from "@/services/publishing";

export async function publishAction(input: unknown) {
  return runAdminAction(z.object({ note: z.string().max(200) }), input, async ({ note }, repo) => {
    const draft = await repo.getDraft();
    const errors = validateForPublish(draft).filter((i) => i.level === "error");
    if (errors.length > 0) {
      throw new ActionError(`Cannot publish: ${errors.length} issue(s) must be fixed first.`);
    }
    // The version is fully written before the active pointer moves (repository contract).
    const version = await repo.createAndActivateVersion(note, await currentAdminId());
    updateTag(PUBLISHED_TAG);
    return { version: version.number };
  });
}

export async function rollbackAction(input: unknown) {
  return runAdminAction(z.object({ versionId: z.string().min(1) }), input, async ({ versionId }, repo) => {
    const target = await repo.getVersion(versionId);
    if (!target) throw new ActionError("That version no longer exists.");
    // Re-validate an old snapshot against the current schema before it goes live.
    if (!contentSnapshotSchema.safeParse(target.content).success) {
      throw new ActionError("That version no longer passes validation and cannot be restored.");
    }
    await repo.activateVersion(versionId, await currentAdminId());
    updateTag(PUBLISHED_TAG);
    return { version: target.version.number };
  });
}

export async function discardDraftAction() {
  return runAdminAction(z.undefined(), undefined, async (_d, repo) => {
    await repo.discardDraft();
  });
}
