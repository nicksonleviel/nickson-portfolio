import { Check } from "lucide-react";
import type { Locale, Project } from "@/lib/validation/content";
import { lines, loc } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";
import { Reveal } from "@/components/shared/reveal";

type Results = Pick<Project, "highlights" | "outcomes">;

const shown = (project: Results, locale: Locale) => ({
  highlights: project.highlights.filter((h) => h.value.trim() || loc(h.label, locale).trim()),
  outcomes: lines(loc(project.outcomes, locale)),
});

export function hasResults(project: Results, locale: Locale): boolean {
  const { highlights, outcomes } = shown(project, locale);
  return highlights.length > 0 || outcomes.length > 0;
}

/** Headline figures as tiles, then what came of the project as a checked list. */
export function ProjectResults({ project, locale }: { project: Results; locale: Locale }) {
  const t = getT(locale, "projects");
  const { highlights, outcomes } = shown(project, locale);

  return (
    <section aria-labelledby="results-heading" className="container-page py-8 sm:py-10">
      <h2 id="results-heading" className="heading-lg mb-5">
        {t("results")}
      </h2>
      {highlights.length > 0 && (
        <ul aria-label={t("highlights")} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((h, i) => (
            <Reveal as="li" key={h.id} delay={Math.min(i * 0.06, 0.24)} className="h-full">
              <div className="lift-card flex h-full flex-col rounded-xl border border-border bg-surface p-5">
                {h.value.trim() && <p className="font-display text-3xl font-semibold leading-tight tracking-tight text-accent-text">{h.value}</p>}
                <p className="mt-1 text-[0.9375rem] leading-snug text-muted">{loc(h.label, locale)}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      )}
      {outcomes.length > 0 && (
        <>
          <h3 className="mb-3 mt-6 font-mono text-[0.8125rem] font-semibold uppercase tracking-[0.12em] text-muted">{t("outcomes")}</h3>
          <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {outcomes.map((line, i) => (
              <Reveal as="li" key={`${i}-${line}`} delay={Math.min(i * 0.05, 0.25)}>
                <span className="flex gap-3 text-[0.9375rem] leading-relaxed text-foreground sm:text-base">
                  <span aria-hidden className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-text">
                    <Check className="size-3.5" />
                  </span>
                  {line}
                </span>
              </Reveal>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
