import "server-only";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { requireAdmin } from "@/lib/auth/admin";
import { getRepositories } from "@/repositories";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";

/**
 * Draft content for the admin preview. Authorization is verified here on every
 * call, independently of the layout. Drafts are never reachable without it.
 */
export async function loadPreview(localeParam: string): Promise<{ locale: Locale; content: ContentSnapshot }> {
  await requireAdmin();
  if (!hasLocale(routing.locales, localeParam)) notFound();
  const repo = await getRepositories();
  const content = await repo.getDraft();
  return { locale: localeParam, content };
}
