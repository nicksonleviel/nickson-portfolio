import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { PROJECT_CATEGORIES } from "@/lib/validation/content";
import type { RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { toCardData } from "../project-card-data";
import { ProjectsExplorer } from "../projects-explorer";
import { EmptyState, PageHeader } from "../section";
import { publicProjects } from "../public-projects";

export function ProjectsView({ content, locale, base }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "projects");
  const projects = publicProjects(content);
  const cards = projects.map((p) => toCardData(p, locale, base));
  // Only categories that actually contain published projects are offered.
  const filters = PROJECT_CATEGORIES.filter((c) => projects.some((p) => p.category === c)).map((c) => ({
    id: c,
    label: t(`categories.${c}`),
  }));

  return (
    <>
      <PageHeader eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <div className="container-page py-12 sm:py-16">
        {cards.length === 0 ? (
          <EmptyState title={t("empty")} />
        ) : (
          <ProjectsExplorer
            projects={cards}
            filters={filters}
            labels={{ filter: t("filterLabel"), all: t("all"), emptyFiltered: t("emptyFiltered") }}
          />
        )}
      </div>
    </>
  );
}
