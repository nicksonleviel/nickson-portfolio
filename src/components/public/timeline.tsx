import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, lines, loc } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";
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
      meta: [e.employmentType.replace("-", " "), loc(e.location, locale)].filter(Boolean),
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

/** Vertical timeline used for experience and education (home preview and About). */
export function Timeline({ items, label }: { items: Item[]; label: string }) {
  return (
    <ol aria-label={label} className="relative">
      <span aria-hidden className="absolute bottom-2 left-[0.4375rem] top-2 w-px bg-border md:left-[11.25rem]" />
      {items.map((item, i) => (
        <Reveal as="li" key={item.id} delay={Math.min(i * 0.05, 0.2)} className="relative grid gap-x-10 gap-y-2 pb-12 pl-8 last:pb-0 md:grid-cols-[10rem_1fr] md:pl-0">
          <p className="font-mono text-xs uppercase tracking-wider text-muted md:pt-1.5 md:text-right">{item.range}</p>
          <span
            aria-hidden
            className="absolute left-0 top-1.5 size-[0.9375rem] rounded-full border border-border-strong bg-background after:absolute after:inset-[3px] after:rounded-full after:bg-accent md:left-[10.75rem]"
          />
          <div className="md:pl-10">
            <h3 className="text-lg font-semibold leading-snug tracking-tight">{item.title}</h3>
            <p className="mt-1 text-[0.9375rem] text-foreground/90">
              {item.org}
              {item.meta.length > 0 && <span className="text-muted"> / {item.meta.join(" / ")}</span>}
            </p>
            {item.description && <p className="prose-measure mt-3 text-sm leading-relaxed text-muted">{item.description}</p>}
            {item.bullets.length > 0 && (
              <ul className="prose-measure mt-3 space-y-1.5 text-sm leading-relaxed text-muted">
                {item.bullets.map((b, bi) => (
                  <li key={bi} className="relative pl-4 before:absolute before:left-0 before:top-[0.6em] before:h-px before:w-2 before:bg-accent">
                    {b}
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
          </div>
        </Reveal>
      ))}
    </ol>
  );
}
