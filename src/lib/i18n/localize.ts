import type { Locale, LocalizedRich, LocalizedText, RichDoc } from "@/lib/validation/content";

/** Returns the requested locale, falling back to English when empty. */
export function loc(value: LocalizedText | undefined, locale: Locale): string {
  if (!value) return "";
  const own = value[locale]?.trim();
  return own ? value[locale] : (value.en ?? "");
}

export function locRich(value: LocalizedRich | undefined, locale: Locale): RichDoc | null {
  if (!value) return null;
  return value[locale] ?? value.en ?? null;
}

/** True when the Indonesian value is empty and English is being shown instead. */
export function isFallback(value: LocalizedText | undefined, locale: Locale): boolean {
  return locale !== "en" && !!value && !value[locale]?.trim() && !!value.en?.trim();
}

export function hasText(value: LocalizedText | undefined): boolean {
  return !!value && (!!value.en?.trim() || !!value.id?.trim());
}

export function paragraphs(text: string): string[] {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function lines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((p) => p.replace(/^[-*\u2022]\s*/, "").trim())
    .filter(Boolean);
}
