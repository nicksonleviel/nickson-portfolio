import { getT } from "@/i18n/messages";
import type { Locale } from "@/lib/validation/content";

/** Said, not shown: a screen reader user hears that a link leaves this tab before following it. */
export function NewTab({ locale }: { locale: Locale }) {
  return <span className="sr-only"> {getT(locale, "common")("newTab")}</span>;
}
