"use server";

import { z } from "zod";
import { ActionError, runAdminAction } from "@/lib/actions";
import { categorySchema, projectSchema, slugSchema, type Project } from "@/lib/validation/content";
import { uid } from "@/lib/utils";

export async function saveProjectAction(input: unknown) {
  return runAdminAction(projectSchema, input, async (project, repo) => {
    const draft = await repo.getDraft();
    const clash = draft.projects.find((p) => p.slug === project.slug && p.id !== project.id);
    if (clash) throw new ActionError("That slug is already used by another project.", { slug: "Slug already in use" });
    if (!draft.siteConfig.categories.some((c) => c.id === project.category)) {
      throw new ActionError("Choose an existing category.", { category: "Category does not exist" });
    }
    const known = new Set(draft.siteConfig.focuses.map((f) => f.id));
    await repo.upsertProject({ ...project, focuses: project.focuses.filter((id) => known.has(id)) });
    return { id: project.id };
  });
}

const flagsSchema = z.object({
  id: z.string().min(1),
  featured: z.boolean().optional(),
  visibility: z.enum(["visible", "hidden"]).optional(),
});

export async function setProjectFlagsAction(input: unknown) {
  return runAdminAction(flagsSchema, input, async ({ id, ...flags }, repo) => {
    const draft = await repo.getDraft();
    const project = draft.projects.find((p) => p.id === id);
    if (!project) throw new Error("not-found");
    await repo.upsertProject({
      ...project,
      ...(flags.featured !== undefined ? { featured: flags.featured } : {}),
      ...(flags.visibility !== undefined ? { visibility: flags.visibility } : {}),
    });
  });
}

export async function deleteProjectAction(input: unknown) {
  return runAdminAction(z.object({ id: z.string().min(1) }), input, ({ id }, repo) => repo.deleteProject(id));
}

/**
 * Receives the order of the projects the admin is looking at (for example only
 * side projects) and writes it back into the same positions of the full list,
 * so the other projects keep their place in the public gallery.
 */
export async function reorderProjectsAction(input: unknown) {
  return runAdminAction(z.array(z.string()).max(200), input, async (ids, repo) => {
    if (new Set(ids).size !== ids.length) throw new ActionError("Duplicate project in order.");
    const draft = await repo.getDraft();
    const current = draft.projects.map((p) => p.id);
    if (ids.some((id) => !current.includes(id))) throw new ActionError("Unknown project in order.");
    const moved = new Set(ids);
    let next = 0;
    await repo.reorderProjects(current.map((id) => (moved.has(id) ? ids[next++] : id)));
  });
}

const categoriesSchema = z
  .array(categorySchema)
  .max(30)
  .refine((list) => new Set(list.map((c) => c.id)).size === list.length, "Each category needs a unique id")
  .refine((list) => list.every((c) => c.name.en.trim().length > 0), "Every category needs an English name");

export async function saveCategoriesAction(input: unknown) {
  return runAdminAction(categoriesSchema, input, async (categories, repo) => {
    const draft = await repo.getDraft();
    const kept = new Set(categories.map((c) => c.id));
    const stranded = draft.projects.filter((p) => !kept.has(p.category));
    if (stranded.length > 0) {
      throw new ActionError(
        `Move these projects to another category first: ${stranded.map((p) => p.title.en || p.slug).slice(0, 5).join(", ")}.`,
      );
    }
    await repo.saveSiteConfig({ ...draft.siteConfig, categories: categories.map((c, order) => ({ ...c, order })) });
  });
}

export async function duplicateProjectAction(input: unknown) {
  return runAdminAction(z.object({ id: z.string().min(1) }), input, async ({ id }, repo) => {
    const draft = await repo.getDraft();
    const source = draft.projects.find((p) => p.id === id);
    if (!source) throw new Error("not-found");
    const taken = new Set(draft.projects.map((p) => p.slug));
    let slug = `${source.slug}-copy`;
    for (let i = 2; taken.has(slug); i++) slug = `${source.slug}-copy-${i}`;
    const copy: Project = slugSchema.safeParse(slug).success
      ? {
          ...structuredClone(source),
          id: uid("prj"),
          slug,
          visibility: "hidden",
          featured: false,
          // A copied canonical URL would point search engines at the original.
          seo: { ...structuredClone(source.seo), canonicalUrl: "" },
          order: draft.projects.length,
          title: { en: `${source.title.en} (copy)`, id: source.title.id ? `${source.title.id} (salinan)` : "" },
        }
      : source;
    await repo.upsertProject(copy);
    return { id: copy.id };
  });
}
