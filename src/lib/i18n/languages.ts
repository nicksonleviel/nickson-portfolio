import { getT } from "@/i18n/messages";
import { loc } from "@/lib/i18n/localize";
import { LANGUAGE_LEVELS, type Locale, type Profile } from "@/lib/validation/content";
import type { LanguageItem } from "@/components/public/language-list";

/** The profile's languages, ready to show, in the order set in the admin. Languages without a name are left out. */
export function languageItems(profile: Profile, locale: Locale): LanguageItem[] {
  const t = getT(locale, "sections");
  return profile.languages
    .filter((l) => loc(l.name, locale).trim())
    .map((l) => ({ id: l.id, name: loc(l.name, locale).trim(), label: t(`languageLevels.${l.level}`), level: LANGUAGE_LEVELS.indexOf(l.level) + 1 }));
}
