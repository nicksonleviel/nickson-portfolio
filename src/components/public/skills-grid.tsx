import type { Locale, SkillCategory } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";
import { LanguageList, type LanguageItem } from "./language-list";

/**
 * Columns for a number of cards, so a row is never left with one lonely card:
 * 2 cards side by side, 3 in a row, 4 as two pairs, more in rows of three.
 */
function columns(cards: number) {
  if (cards <= 1) return "";
  if (cards === 2 || cards === 4) return "sm:grid-cols-2";
  return "sm:grid-cols-2 lg:grid-cols-3";
}

/**
 * Skills grouped by category, one card each, with the spoken languages as the last card of the
 * same grid. Only categories that contain skills render.
 */
export function SkillsGrid({
  categories,
  locale,
  languages = [],
  languagesLabel = "",
}: {
  categories: SkillCategory[];
  locale: Locale;
  languages?: LanguageItem[];
  languagesLabel?: string;
}) {
  const visible = [...categories].sort((a, b) => a.order - b.order).filter((c) => c.skills.length > 0);
  const cards = visible.length + (languages.length > 0 ? 1 : 0);
  if (cards === 0) return null;
  const card = "rounded-xl bg-surface p-6 sm:p-7";

  return (
    <div className={cn("grid gap-3", columns(cards))}>
      {visible.map((c, i) => (
        <Reveal key={c.id} delay={Math.min(i * 0.04, 0.16)} className={card}>
          <p className="font-mono text-[0.8125rem] font-medium uppercase tracking-wider text-muted">{String(i + 1).padStart(2, "0")}</p>
          <h3 className="mt-3 text-base font-semibold tracking-tight">{loc(c.name, locale)}</h3>
          {hasText(c.description) && <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{loc(c.description, locale)}</p>}
          <ul className="mt-5 flex flex-wrap gap-2">
            {c.skills.map((s) => (
              <li
                key={s.id}
                className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] px-3 py-1 text-[0.875rem] font-medium text-foreground"
                title={hasText(s.level) ? loc(s.level, locale) : undefined}
              >
                {s.name}
                {hasText(s.level) && <span className="ml-1.5 text-[0.8125rem] text-muted">{loc(s.level, locale)}</span>}
              </li>
            ))}
          </ul>
        </Reveal>
      ))}
      {languages.length > 0 && (
        <Reveal delay={Math.min(visible.length * 0.04, 0.16)} className={card}>
          <p className="font-mono text-[0.8125rem] font-medium uppercase tracking-wider text-muted">{String(visible.length + 1).padStart(2, "0")}</p>
          <h3 className="mt-3 text-base font-semibold tracking-tight">{languagesLabel}</h3>
          <LanguageList items={languages} variant="rows" className="mt-5" />
        </Reveal>
      )}
    </div>
  );
}
