import type { Category, Locale } from "@/lib/validation/content";
import { loc } from "@/lib/i18n/localize";

/** Display name of a category, falling back to English, then to the raw id. */
export function categoryName(categories: Category[], id: string, locale: Locale): string {
  const found = categories.find((c) => c.id === id);
  return (found ? loc(found.name, locale).trim() : "") || id;
}
