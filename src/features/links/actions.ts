"use server";

import { randomInt } from "node:crypto";
import { z } from "zod";
import { ActionError, runAdminAction } from "@/lib/actions";
import { REF_CODE } from "@/lib/analytics/ref";
import { LOCALES, slugSchema } from "@/lib/validation/content";

const codeSchema = z.string().regex(REF_CODE, "Use 3 to 40 lowercase letters, numbers and hyphens");
const linkSchema = z.object({
  label: z.string().trim().min(1, "Enter a name you will recognise").max(80),
  code: z.union([z.literal(""), codeSchema]),
  focus: z.union([z.literal(""), slugSchema]),
  locale: z.enum(LOCALES),
});

/** No vowels or look-alike characters, so a code is never a word and is easy to retype. */
const ALPHABET = "bcdfghjkmnpqrstvwxz23456789";
const randomCode = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** Links are not part of the draft: they work as soon as they are created. */
export async function createLinkAction(input: unknown) {
  return runAdminAction(linkSchema, input, async ({ code, ...link }, repo) => {
    const chosen = code || randomCode();
    const created = await repo.createLink({ ...link, code: chosen, createdAt: new Date().toISOString() });
    if (!created) throw new ActionError("That link code is already used.", { code: "Already used. Choose another one." });
    return { code: chosen };
  });
}

export async function deleteLinkAction(input: unknown) {
  return runAdminAction(z.object({ code: codeSchema }), input, async ({ code }, repo) => {
    await repo.deleteLink(code);
  });
}
