import "server-only";
import type { Category, Locale, Project } from "@/lib/validation/content";
import { categoryName } from "@/lib/i18n/categories";
import { loc } from "@/lib/i18n/localize";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import type { ProjectCardData } from "./project-card";

export function toCardData(project: Project, locale: Locale, base: RouteBase, categories: Category[]): ProjectCardData {
  const t = getT(locale, "projects");
  return {
    id: project.id,
    href: buildHref(base, locale, `/projects/${project.slug}`),
    title: loc(project.title, locale),
    summary: loc(project.summary, locale),
    category: project.category,
    categoryLabel: categoryName(categories, project.category, locale),
    technologies: project.technologies,
    year: project.year,
    thumbnail: project.thumbnail,
    locale,
    cta: t("viewCaseStudy"),
  };
}

