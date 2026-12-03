import "server-only";
import type { ZodType } from "zod";
import { assertAdminAction, type ActionResult } from "@/lib/auth/admin";
import { getRepositories, type Repositories } from "@/repositories";

/** Throw inside an action to return a user-facing error (never internal details). */
export class ActionError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

/**
 * Standard pipeline for every privileged server action:
 * authorize -> validate input -> run -> typed result. Errors never leak internals.
 */
export async function runAdminAction<I, R = undefined>(
  schema: ZodType<I>,
  input: unknown,
  fn: (data: I, repo: Repositories) => Promise<R>,
): Promise<ActionResult<R>> {
  const denied = await assertAdminAction();
  if (denied) return denied as ActionResult<R>;

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join(".") || "_";
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Please fix the highlighted fields.", fieldErrors };
  }

  try {
    const repo = await getRepositories();
    return { ok: true, data: await fn(parsed.data, repo) };
  } catch (err) {
    if (err instanceof ActionError) return { ok: false, error: err.message, fieldErrors: err.fieldErrors };
    console.error("[admin-action] failed:", err instanceof Error ? err.message : "unknown error");
    return { ok: false, error: "Something went wrong. Nothing was changed." };
  }
}
