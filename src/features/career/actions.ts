"use server";

import { z } from "zod";
import { runAdminAction } from "@/lib/actions";
import { certificationSchema, educationSchema, experienceSchema, languageSkillSchema, skillCategorySchema } from "@/lib/validation/content";

const idList = z.array(z.string()).max(200);
const idOnly = z.object({ id: z.string().min(1) });

export async function saveExperienceAction(input: unknown) {
  return runAdminAction(experienceSchema, input, (e, repo) => repo.upsertExperience(e));
}
export async function deleteExperienceAction(input: unknown) {
  return runAdminAction(idOnly, input, ({ id }, repo) => repo.deleteExperience(id));
}
export async function reorderExperienceAction(input: unknown) {
  return runAdminAction(idList, input, (ids, repo) => repo.reorderExperience(ids));
}

export async function saveEducationAction(input: unknown) {
  return runAdminAction(educationSchema, input, (e, repo) => repo.upsertEducation(e));
}
export async function deleteEducationAction(input: unknown) {
  return runAdminAction(idOnly, input, ({ id }, repo) => repo.deleteEducation(id));
}
export async function reorderEducationAction(input: unknown) {
  return runAdminAction(idList, input, (ids, repo) => repo.reorderEducation(ids));
}

export async function saveCertificationAction(input: unknown) {
  return runAdminAction(certificationSchema, input, (c, repo) => repo.upsertCertification(c));
}
export async function deleteCertificationAction(input: unknown) {
  return runAdminAction(idOnly, input, ({ id }, repo) => repo.deleteCertification(id));
}
export async function reorderCertificationsAction(input: unknown) {
  return runAdminAction(idList, input, (ids, repo) => repo.reorderCertifications(ids));
}

export async function saveSkillsAction(input: unknown) {
  return runAdminAction(z.array(skillCategorySchema).max(30), input, async (cats, repo) => {
    const draft = await repo.getDraft();
    const known = new Set(draft.siteConfig.focuses.map((f) => f.id));
    await repo.saveSkills(cats.map((c) => ({ ...c, skills: c.skills.map((s) => ({ ...s, focuses: s.focuses.filter((id) => known.has(id)) })) })));
  });
}

/** Languages live on the profile. Only that list is replaced; the rest of the profile draft is kept. */
export async function saveLanguagesAction(input: unknown) {
  return runAdminAction(z.array(languageSkillSchema).max(20), input, async (languages, repo) => {
    const draft = await repo.getDraft();
    await repo.saveProfile({ ...draft.profile, languages });
  });
}