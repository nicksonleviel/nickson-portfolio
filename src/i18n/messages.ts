import { createTranslator } from "next-intl";
import en from "./messages/en.json";
import id from "./messages/id.json";
import type { Locale } from "@/lib/validation/content";

export type Messages = typeof en;

const dictionaries: Record<Locale, Messages> = { en, id };

export function loadMessages(locale: Locale): Messages {
  return dictionaries[locale] ?? en;
}

/**
 * Request-independent translator. Used by server components that receive an
 * explicit locale (public pages and the admin draft preview share them).
 */
export function getT(locale: Locale, namespace?: keyof Messages) {
  return createTranslator({
    locale,
    messages: loadMessages(locale),
    namespace: namespace as never,
  }) as unknown as (key: string, values?: Record<string, string | number>) => string;
}
