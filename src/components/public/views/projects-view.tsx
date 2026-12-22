import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { categoryName } from "@/lib/i18n/categories";
import type { RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { toCardData } from "../project-card-data";
import { ProjectsExplorer } from "../projects-explorer";
import { PageTransition } from "../page-transition";
import { EmptyState, PageHeader } from "../section";
import { publicProjects } from "../public-projects";

export function ProjectsView({ content, locale, base }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "projects");
  const projects = publicProjects(content);
  const categories = [...content.siteConfig.categories].sort((a, b) => a.order - b.order);
  const cards = projects.map((p) => toCardData(p, locale, base, content.siteConfig.categories));
  // Only categories that actually contain published projects are offered.
  const filters = categories
    .filter((c) => projects.some((p) => p.category === c.id))
    .map((c) => ({ id: c.id, label: categoryName(categories, c.id, locale) }));

  if (cards.length === 0) {
    return (
      <PageTransition>
        <PageHeader eyebrow={t("eyebrow")} title={t("title")} />
        <div className="container-page pb-16">
          <EmptyState title={t("empty")} />
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <ProjectsExplorer
        projects={cards}
        filters={filters}
        eyebrow={t("eyebrow")}
        title={t("title")}
        labels={{ filter: t("filterLabel"), all: t("all"), emptyFiltered: t("emptyFiltered"), shown: t("shown", { count: "{count}" }) }}
      />
    </PageTransition>
  );
}
