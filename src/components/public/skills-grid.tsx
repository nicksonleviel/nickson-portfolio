import type { Locale, SkillCategory } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { Reveal } from "@/components/shared/reveal";

/** Skills grouped by category. Only categories that contain skills render. */
export function SkillsGrid({ categories, locale }: { categories: SkillCategory[]; locale: Locale }) {
  const visible = [...categories].sort((a, b) => a.order - b.order).filter((c) => c.skills.length > 0);
  if (visible.length === 0) return null;

  return (
    <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
      {visible.map((c, i) => (
        <Reveal key={c.id} delay={Math.min(i * 0.04, 0.16)} className="bg-surface p-6 sm:p-7">
          <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted">{String(i + 1).padStart(2, "0")}</p>
          <h3 className="mt-3 text-base font-semibold tracking-tight">{loc(c.name, locale)}</h3>
          {hasText(c.description) && <p className="mt-1.5 text-sm leading-relaxed text-muted">{loc(c.description, locale)}</p>}
          <ul className="mt-5 flex flex-wrap gap-2">
            {c.skills.map((s) => (
              <li
                key={s.id}
                className="rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] px-3 py-1 font-mono text-[0.6875rem] font-medium text-foreground transition-colors duration-[var(--duration-fast)] hover:border-accent"
                title={hasText(s.level) ? loc(s.level, locale) : undefined}
              >
                {s.name}
                {hasText(s.level) && <span className="ml-1.5 text-xs text-muted">{loc(s.level, locale)}</span>}
              </li>
            ))}
          </ul>
        </Reveal>
      ))}
    </div>
  );
}
