import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, lines, loc } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";
import { employmentLabel } from "@/lib/i18n/labels";
import { Reveal } from "@/components/shared/reveal";
import { Badge } from "@/components/ui/badge";

export function formatMonth(ym: string, locale: Locale) {
  const [y, m] = ym.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

type Item = {
  id: string;
  range: string;
  title: string;
  org: string;
  meta: string[];
  description: string;
  bullets: string[];
  tags: string[];
};

function range(start: string, end: string | null, current: boolean, locale: Locale, present: string) {
  return `${formatMonth(start, locale)} - ${current || !end ? present : formatMonth(end, locale)}`;
}

export function experienceItems(content: ContentSnapshot, locale: Locale, homeOnly: boolean): Item[] {
  const present = getT(locale, "sections")("present");
  return content.experience
    .filter((e) => !homeOnly || e.showOnHome)
    .sort((a, b) => a.order - b.order)
    .map((e) => ({
      id: e.id,
      range: range(e.startDate, e.endDate, e.current, locale, present),
      title: loc(e.role, locale),
      org: e.organization,
      meta: [employmentLabel(e.employmentType, locale), loc(e.location, locale)].filter(Boolean),
      description: "",
      bullets: lines(loc(e.description, locale)),
      tags: e.technologies,
    }));
}

export function educationItems(content: ContentSnapshot, locale: Locale, homeOnly: boolean): Item[] {
  const present = getT(locale, "sections")("present");
  return content.education
    .filter((e) => !homeOnly || e.showOnHome)
    .sort((a, b) => a.order - b.order)
    .map((e) => ({
      id: e.id,
      range: range(e.startDate, e.endDate, e.current, locale, present),
      title: [loc(e.degree, locale), loc(e.field, locale)].filter(Boolean).join(", "),
      org: e.institution,
      meta: [],
      description: hasText(e.description) ? loc(e.description, locale) : "",
      bullets: lines(loc(e.achievements, locale)),
      tags: [],
    }));
}

/** Compact entry list used for experience and education: title and date on one line, space between entries instead of rules. */
export function Timeline({ items, label }: { items: Item[]; label: string }) {
  return (
    <ol aria-label={label} className="-mx-5 space-y-1">
      {items.map((item, i) => (
        <Reveal
          as="li"
          key={item.id}
          delay={Math.min(i * 0.05, 0.2)}
          className="relative rounded-xl px-5 py-6 transition-[background-color,translate] duration-[var(--duration-base)] before:absolute before:inset-y-5 before:left-0 before:w-0.5 before:origin-top before:scale-y-0 before:rounded-full before:bg-accent before:transition-transform before:duration-[var(--duration-slow)] hover:translate-x-1 hover:bg-[var(--glass-fill)] hover:before:scale-y-100"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="font-display text-lg font-medium leading-snug tracking-tight">{item.title}</h3>
            <p className="font-mono text-[0.8125rem] font-medium uppercase tracking-wider text-muted">{item.range}</p>
          </div>
          <p className="mt-1 text-[0.9375rem] text-muted">
            {item.org}
            {item.meta.length > 0 && <span> / {item.meta.join(" / ")}</span>}
          </p>
          {item.description && <p className="prose-measure mt-3 text-[0.9375rem] leading-relaxed text-muted sm:text-base">{item.description}</p>}
          {item.bullets.length > 0 && (
            <ul className="prose-measure mt-3 space-y-2 text-[0.9375rem] leading-relaxed text-muted sm:text-base">
              {item.bullets.map((b, bi) => (
                <li key={bi} className="flex gap-2.5">
                  <span aria-hidden className="text-accent-text">&ndash;</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          )}
          {item.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {item.tags.map((t) => (
                <li key={t}>
                  <Badge>{t}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      ))}
    </ol>
  );
}
