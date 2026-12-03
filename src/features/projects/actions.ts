"use server";

import { z } from "zod";
import { ActionError, runAdminAction } from "@/lib/actions";
import { projectSchema, slugSchema, type Project } from "@/lib/validation/content";
import { uid } from "@/lib/utils";

export async function saveProjectAction(input: unknown) {
  return runAdminAction(projectSchema, input, async (project, repo) => {
    const draft = await repo.getDraft();
    const clash = draft.projects.find((p) => p.slug === project.slug && p.id !== project.id);
    if (clash) throw new ActionError("That slug is already used by another project.", { slug: "Slug already in use" });
    await repo.upsertProject(project);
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

export async function reorderProjectsAction(input: unknown) {
  return runAdminAction(z.array(z.string()).max(200), input, (ids, repo) => repo.reorderProjects(ids));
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
          order: draft.projects.length,
          title: { en: `${source.title.en} (copy)`, id: source.title.id ? `${source.title.id} (salinan)` : "" },
        }
      : source;
    await repo.upsertProject(copy);
    return { id: copy.id };
  });
}
