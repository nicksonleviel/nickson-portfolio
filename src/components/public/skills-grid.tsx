import { SKILL_GROUPS, type Locale, type SkillCategory, type SkillGroup } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { Reveal } from "@/components/shared/reveal";

/**
 * Skills grouped by category, in two halves: technical skills, then tools.
 * Only categories that contain skills render. With only one half filled, its heading is left out.
 */
export function SkillsGrid({
  categories,
  locale,
  labels,
  titled = false,
}: {
  categories: SkillCategory[];
  locale: Locale;
  labels: Record<SkillGroup, string>;
  /** Show the heading even for a single half, when other titled parts (languages) follow. */
  titled?: boolean;
}) {
  const visible = [...categories].sort((a, b) => a.order - b.order).filter((c) => c.skills.length > 0);
  const halves = SKILL_GROUPS.map((group) => ({ group, items: visible.filter((c) => c.group === group) })).filter((h) => h.items.length > 0);
  if (halves.length === 0) return null;
  // Cards are numbered across both halves: 01, 02, ...
  const numberOf = new Map(halves.flatMap((h) => h.items).map((c, i) => [c.id, i + 1]));

  return (
    <div className="space-y-10">
      {halves.map(({ group, items }) => (
        <div key={group}>
          {(titled || halves.length > 1) && (
            <Reveal className="mb-4 flex items-baseline gap-3">
              <h3 className="font-display text-xl font-semibold tracking-tight">{labels[group]}</h3>
              <span className="font-mono text-[0.8125rem] font-medium text-muted">{new Set(items.flatMap((c) => c.skills.map((s) => s.name.toLowerCase()))).size}</span>
            </Reveal>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c, i) => {
              const number = numberOf.get(c.id) ?? i + 1;
              return (
                <Reveal key={c.id} delay={Math.min(i * 0.04, 0.16)} className="rounded-xl bg-surface p-6 sm:p-7">
                  <p className="font-mono font-medium text-[0.8125rem] uppercase tracking-wider text-muted">{String(number).padStart(2, "0")}</p>
                  <h4 className="mt-3 text-base font-semibold tracking-tight">{loc(c.name, locale)}</h4>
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
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
