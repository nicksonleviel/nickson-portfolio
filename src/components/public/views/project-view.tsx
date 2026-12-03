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
import { publicProjects } from "../public-projects";

export function ProjectView({
  project,
  content,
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
  const list = publicProjects(content);
  const idx = list.findIndex((p) => p.id === project.id);
  const next = list.length > 1 ? list[(idx + 1) % list.length] : null;

  return (
    <article>
      <header className="border-b border-border-subtle">
        <div className="container-page py-12 sm:py-16">
          <Link
            href={buildHref(base, locale, "/projects")}
            className="group mb-8 inline-flex min-h-11 items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4 transition-transform duration-[var(--duration-base)] group-hover:-translate-x-0.5" aria-hidden />
            {t("back")}
          </Link>

          <Reveal>
            <p className="eyebrow mb-4">{t(`categories.${project.category}`)}</p>
            <h1 className="heading-xl max-w-4xl text-[clamp(2.25rem,4.5vw+0.5rem,3.75rem)]">{loc(project.title, locale)}</h1>
            <p className="prose-measure mt-5 text-lg leading-relaxed text-muted">{loc(project.summary, locale)}</p>
          </Reveal>

          <dl className="mt-10 grid gap-6 border-t border-border-subtle pt-6 sm:grid-cols-3">
            {project.year && (
              <div>
                <dt className="eyebrow">{t("year")}</dt>
                <dd className="mt-2 text-sm text-foreground">{project.year}</dd>
              </div>
            )}
            <div>
              <dt className="eyebrow">{t("category")}</dt>
              <dd className="mt-2 text-sm text-foreground">{t(`categories.${project.category}`)}</dd>
            </div>
            {project.technologies.length > 0 && (
              <div className="sm:col-span-1">
                <dt className="eyebrow">{t("technologies")}</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {project.technologies.map((tech) => (
                    <Badge key={tech}>{tech}</Badge>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      <div className="container-page pt-10 sm:pt-14">
        <div className="aspect-[16/8] overflow-hidden rounded-lg border border-border bg-surface">
          {project.thumbnail ? (
            <MediaImage media={project.thumbnail} locale={locale} priority sizes="(min-width: 1280px) 1216px, 100vw" />
          ) : (
            <MediaPlaceholder />
          )}
        </div>
      </div>

      {sections.length > 0 && (
        <div className="container-page grid gap-12 py-14 sm:py-20 lg:grid-cols-[14rem_1fr] lg:gap-16">
          <nav aria-label="Case study sections" className="hidden lg:block">
            <ol className="sticky top-28 space-y-1 border-l border-border">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#section-${s.id}`}
                    className="-ml-px flex min-h-9 items-center gap-3 border-l border-transparent py-1.5 pl-4 text-sm text-muted transition-colors hover:border-accent hover:text-foreground"
                  >
                    <span className="font-mono text-[0.6875rem]">{String(i + 1).padStart(2, "0")}</span>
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

      {next && (
        <aside className="border-t border-border-subtle">
          <div className="container-page">
            <Link
              href={buildHref(base, locale, `/projects/${next.slug}`)}
              className="group flex min-h-28 items-center justify-between gap-6 py-8"
            >
              <span>
                <span className="eyebrow block">{t("next")}</span>
                <span className="mt-2 block text-xl font-semibold tracking-tight sm:text-2xl">{loc(next.title, locale)}</span>
              </span>
              <ArrowRight className="size-6 shrink-0 text-muted transition-all duration-[var(--duration-base)] group-hover:translate-x-1 group-hover:text-accent-text" aria-hidden />
            </Link>
          </div>
        </aside>
      )}
    </article>
  );
}
