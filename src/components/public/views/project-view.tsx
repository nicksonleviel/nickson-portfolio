import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Locale, Project } from "@/lib/validation/content";
import type { ContentSnapshot } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { categoryName } from "@/lib/i18n/categories";
import { extraLinks } from "@/lib/content/project-links";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { MediaImage, MediaPlaceholder } from "@/components/shared/media-image";
import { NewTab } from "@/components/shared/new-tab";
import { Reveal } from "@/components/shared/reveal";
import { AppShowcaseSection, hasShowcaseMedia, StoreLinks } from "../app-showcase";
import { CaseStudyBody, sectionTitle, visibleSections } from "../case-study";
import { PageTransition } from "../page-transition";
import { publicProjects } from "../public-projects";
import { hasResults, ProjectResults } from "../project-results";
import { ProjectImageTransition } from "../project-image-transition";
import { SectionIndex } from "../section-index";
import { Eyebrow } from "../section";
import { SiteLink } from "../site-link";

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
  const category = categoryName(content.siteConfig.categories, project.category, locale);
  // The project's own heading for its tag list, or "Technologies".
  const listLabel = (project.technologiesLabel ? loc(project.technologiesLabel, locale).trim() : "") || t("technologies");
  const eyebrow = [category, project.year].filter(Boolean).join(" \u2022 ");
  const links = extraLinks(project);
  // The one after this in gallery order, starting over after the last.
  const all = publicProjects(content);
  const at = all.findIndex((p) => p.id === project.id);
  const next = at >= 0 && all.length > 1 ? all[(at + 1) % all.length] : null;
  const showThumb = !!project.thumbnail || !hasShowcaseMedia(project.app);

  return (
    <PageTransition>
      <article>
        <header>
          <div className="container-page pb-8 pt-10 sm:pt-12">
            <SiteLink
              href={buildHref(base, locale, "/projects")}
              transitionTypes={["project"]}
              className="group mb-8 inline-flex min-h-9 items-center gap-2 font-mono font-medium text-[0.8125rem] text-muted transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3.5 transition-transform duration-[var(--duration-base)] group-hover:-translate-x-0.5" aria-hidden />
              {t("back")}
            </SiteLink>

            <div className={cn("grid gap-8", showThumb && "lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center lg:gap-12")}>
              <Reveal immediate>
                <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
                <h1 className="max-w-4xl font-display text-[clamp(2.25rem,4vw+1rem,3.75rem)] font-medium leading-[1.05] tracking-[-0.035em] text-balance">
                  {loc(project.title, locale)}
                </h1>
                <p className="prose-measure mt-5 text-base leading-relaxed text-muted sm:text-[1.0625rem]">{loc(project.summary, locale)}</p>
                <StoreLinks app={project.app} locale={locale} />
              </Reveal>
              {/* A modest picture beside the title, so the page opens on the text, not a banner.
                  With screenshots to show, a missing thumbnail needs no placeholder. */}
              {showThumb && (
                <Reveal immediate delay={0.08} className="w-full max-w-md lg:max-w-none">
                  <ProjectImageTransition projectId={project.id}>
                    <div className="aspect-[4/3] overflow-hidden rounded-xl border border-border bg-surface">
                      {project.thumbnail ? (
                        <MediaImage media={project.thumbnail} locale={locale} priority sizes="(min-width: 1024px) 352px, (min-width: 640px) 448px, 100vw" />
                      ) : (
                        <MediaPlaceholder />
                      )}
                    </div>
                  </ProjectImageTransition>
                </Reveal>
              )}
            </div>

            {/* No box: a hairline and a shared left edge keep it in order. Every label sits above its value. */}
            <div className="mt-10 grid gap-y-6 border-t border-border pt-6">
              <dl className="flex flex-wrap gap-x-16 gap-y-5">
                <Fact label={t("category")}>{category}</Fact>
                {hasText(project.role) && <Fact label={t("role")}>{loc(project.role, locale)}</Fact>}
                {project.year && <Fact label={t("year")}>{project.year}</Fact>}
              </dl>
              {project.technologies.length > 0 && (
                <Group label={listLabel}>
                  <ul aria-label={listLabel} className="flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <li key={tech}>
                        <Badge className="bg-surface text-foreground transition-[translate,border-color] duration-[var(--duration-base)] hover:-translate-y-0.5 hover:border-accent">{tech}</Badge>
                      </li>
                    ))}
                  </ul>
                </Group>
              )}
              {links.length > 0 && (
                <Group label={t("links")}>
                  <ul aria-label={t("links")} className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[0.875rem]">
                    {links.map((l) => (
                      <li key={l.id}>
                        <a
                          href={l.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group link-underline inline-flex min-h-8 items-center gap-1 text-accent-text transition-colors hover:text-accent-hover"
                        >
                          {loc(l.label, locale) || l.url}
                          <NewTab locale={locale} />
                          <ArrowUpRight className="size-3.5 transition-transform duration-[var(--duration-base)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                        </a>
                      </li>
                    ))}
                  </ul>
                </Group>
              )}
            </div>
          </div>
        </header>

        {hasResults(project, locale) && <ProjectResults project={project} locale={locale} />}

        <AppShowcaseSection app={project.app} locale={locale} />

        {sections.length > 0 && (
          <div className="container-page grid gap-12 py-12 sm:py-16 lg:grid-cols-[14rem_1fr] lg:gap-16">
            <SectionIndex label={t("indexLabel")} sections={sections.map((s) => ({ id: s.id, title: sectionTitle(s, locale) }))} />
            <div className="min-w-0 max-w-3xl">
              <CaseStudyBody sections={sections} locale={locale} />
            </div>
          </div>
        )}

        <nav aria-label={t("more")}>
          <div className="container-page py-6">
            {next && (
              <SiteLink
                href={buildHref(base, locale, `/projects/${next.slug}`)}
                transitionTypes={["project"]}
                className="lift-card group mb-4 flex items-center justify-between gap-5 rounded-xl border border-border bg-surface p-5 hover:border-accent sm:p-6"
              >
                <span className="min-w-0">
                  <span className={factLabel}>{t("next")}</span>
                  <span className="mt-2 block font-display text-xl font-medium tracking-tight text-foreground sm:text-2xl">{loc(next.title, locale)}</span>
                  <span className="mt-1 line-clamp-2 text-[0.9375rem] text-muted">{loc(next.summary, locale)}</span>
                </span>
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-border-strong text-foreground transition-colors duration-[var(--duration-base)] group-hover:border-accent group-hover:bg-accent group-hover:text-accent-foreground"
                >
                  <ArrowRight className="size-4 transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5" />
                </span>
              </SiteLink>
            )}
            <div className="flex items-center justify-between gap-6">
              <p className="font-mono font-medium text-[0.8125rem] uppercase tracking-[0.14em] text-muted">{t("more")}</p>
              <SiteLink
                href={buildHref(base, locale, "/projects")}
                className="group inline-flex min-h-9 items-center gap-2 text-sm font-medium text-accent-text transition-colors hover:text-accent-hover"
              >
                {t("browseAll")}
                <ArrowRight className="size-4 transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5" aria-hidden />
              </SiteLink>
            </div>
          </div>
        </nav>
      </article>
    </PageTransition>
  );
}

const factLabel = "font-mono text-[0.75rem] font-medium uppercase tracking-[0.14em] text-muted";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={factLabel}>{label}</dt>
      <dd className="mt-1 text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

/** A list under its label. */
function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p aria-hidden className={cn(factLabel, "mb-2.5")}>
        {label}
      </p>
      {children}
    </div>
  );
}
