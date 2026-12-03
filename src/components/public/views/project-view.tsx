import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Locale, Project } from "@/lib/validation/content";
import type { ContentSnapshot } from "@/lib/validation/content";
import { loc } from "@/lib/i18n/localize";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { Badge } from "@/components/ui/badge";
import { MediaImage, MediaPlaceholder } from "@/components/shared/media-image";
import { Reveal } from "@/components/shared/reveal";
import { CaseStudyBody, sectionTitle, visibleSections } from "../case-study";
import { Eyebrow } from "../section";

export function ProjectView({
  project,
  locale,
  base,
}: {
  project: Project;
  content: ContentSnapshot;
  locale: Locale;
  base: RouteBase;
}) {
  const t = getT(locale, "projects");
  const sections = visibleSections(project.sections, locale);
  const category = t(`categories.${project.category}`);
  const eyebrow = [category, project.year].filter(Boolean).join(" \u2022 ");

  return (
    <article>
      <header>
        <div className="container-page pb-8 pt-10 sm:pt-12">
          <Link
            href={buildHref(base, locale, "/projects")}
            className="group mb-8 inline-flex min-h-9 items-center gap-2 font-mono text-[0.6875rem] text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 transition-transform duration-[var(--duration-base)] group-hover:-translate-x-0.5" aria-hidden />
            {t("back")}
          </Link>

          <Reveal>
            <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
            <h1 className="max-w-4xl font-display text-[clamp(2.25rem,4vw+1rem,3.75rem)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">
              {loc(project.title, locale)}
            </h1>
            <p className="prose-measure mt-5 text-base leading-relaxed text-muted sm:text-[1.0625rem]">{loc(project.summary, locale)}</p>
          </Reveal>

          <div className="mt-8 flex flex-col gap-5 border-y border-border-subtle py-5 sm:flex-row sm:items-center sm:justify-between">
            <dl className="flex flex-wrap gap-x-10 gap-y-4">
              <div>
                <dt className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-muted">{t("category")}</dt>
                <dd className="mt-1 text-sm font-medium text-foreground">{category}</dd>
              </div>
              {project.year && (
                <div>
                  <dt className="font-mono text-[0.625rem] uppercase tracking-[0.14em] text-muted">{t("year")}</dt>
                  <dd className="mt-1 text-sm font-medium text-foreground">{project.year}</dd>
                </div>
              )}
            </dl>
            {project.technologies.length > 0 && (
              <ul aria-label={t("technologies")} className="flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <li key={tech}>
                    <Badge className="bg-surface text-foreground">{tech}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </header>

      <div className="container-page">
        <div className="aspect-[16/8] overflow-hidden rounded-xl border border-border bg-surface">
          {project.thumbnail ? (
            <MediaImage media={project.thumbnail} locale={locale} priority sizes="(min-width: 1280px) 1216px, 100vw" />
          ) : (
            <MediaPlaceholder />
          )}
        </div>
      </div>

      {sections.length > 0 && (
        <div className="container-page grid gap-12 py-12 sm:py-16 lg:grid-cols-[14rem_1fr] lg:gap-16">
          <nav aria-label={t("indexLabel")} className="hidden lg:block">
            <ol className="sticky top-28 space-y-0.5 border-l border-border">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#section-${s.id}`}
                    className="-ml-px flex min-h-8 items-center gap-2.5 border-l border-transparent py-1 pl-4 font-mono text-[0.6875rem] text-muted transition-colors hover:border-accent hover:text-accent-text"
                  >
                    <span>{String(i + 1).padStart(2, "0")}{" //"}</span>
                    <span className="line-clamp-2">{sectionTitle(s, locale)}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="min-w-0 max-w-3xl">
            <CaseStudyBody sections={sections} locale={locale} />
          </div>
        </div>
      )}

      <aside className="border-t border-border-subtle">
        <div className="container-page flex items-center justify-between gap-6 py-6">
          <p className="font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-muted">{t("more")}</p>
          <Link
            href={buildHref(base, locale, "/projects")}
            className="group inline-flex min-h-9 items-center gap-2 text-sm font-medium text-accent-text transition-colors hover:text-accent-hover"
          >
            {t("browseAll")}
            <ArrowRight className="size-4 transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </aside>
    </article>
  );
}
