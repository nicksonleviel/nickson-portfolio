import type { Locale, Resume, SiteConfig } from "@/lib/validation/content";

/**
 * The resume a visitor should receive. Indonesian visitors get the Indonesian
 * file when one is published, otherwise the default file. English visitors get
 * the default file, or the Indonesian one when it is the only file configured.
 */
export function resumeFor(config: Pick<SiteConfig, "resume" | "resumeId">, locale: Locale): Resume | null {
  if (locale === "id") return config.resumeId ?? config.resume;
  return config.resume ?? config.resumeId;
}
