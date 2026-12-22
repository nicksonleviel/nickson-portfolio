import "server-only";
import { z } from "zod";
import {
  certificationSchema,
  educationSchema,
  experienceSchema,
  mediaRef,
  profileSchema,
  projectSchema,
  sectionSchema,
  siteConfigSchema,
  skillCategorySchema,
  type Certification,
  type Education,
  type Experience,
  type Profile,
  type Project,
  type SiteConfig,
  type SkillCategory,
} from "@/lib/validation/content";
import type { MediaAsset } from "../types";

/**
 * Translation between application objects and Firestore documents.
 *
 * Case-study content (sections, blocks, rich text) is stored as one JSON string.
 * Firestore rejects nested arrays and limits map nesting to 20 levels, which
 * deeply nested rich-text lists can exceed. The string is validated with Zod on
 * every write and every read, so it is still a validated document.
 */

const SAFE_ID = /^[A-Za-z0-9_-]{1,100}$/;

/** Document ids come from the client. Reject anything that could address another path. */
export function assertDocId(id: string): string {
  if (!SAFE_ID.test(id)) throw new Error("Invalid document id.");
  return id;
}

/** Parses stored data. A failure names the document but never includes its content. */
function parseStored<S extends z.ZodType>(schema: S, data: unknown, where: string): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(`Stored document failed validation: ${where}`);
  }
  return result.data;
}

export const decodeProfile = (data: unknown): Profile => parseStored(profileSchema, data, "profile");
export const decodeSiteConfig = (data: unknown): SiteConfig => parseStored(siteConfigSchema, data, "siteConfig");
export const decodeExperience = (id: string, data: unknown): Experience => parseStored(experienceSchema, data, `experience/${id}`);
export const decodeEducation = (id: string, data: unknown): Education => parseStored(educationSchema, data, `education/${id}`);
export const decodeSkillCategory = (id: string, data: unknown): SkillCategory =>
  parseStored(skillCategorySchema, data, `skills/${id}`);

export const decodeCertification = (id: string, data: unknown): Certification => parseStored(certificationSchema, data, `certifications/${id}`);

export function encodeProject(project: Project): Record<string, unknown> {
  const { sections, ...rest } = project;
  return { ...rest, sectionsJson: JSON.stringify(sections) };
}

export function decodeProject(id: string, data: Record<string, unknown>): Project {
  const { sectionsJson, ...rest } = data;
  let sections: unknown = [];
  if (typeof sectionsJson === "string") {
    try {
      sections = JSON.parse(sectionsJson);
    } catch {
      throw new Error(`Stored document failed validation: projects/${id}`);
    }
  }
  // Validate the sections separately so the error names the right part.
  parseStored(z.array(sectionSchema), sections, `projects/${id}/sections`);
  return parseStored(projectSchema, { ...rest, sections }, `projects/${id}`);
}

const mediaAssetSchema = z.object({
  id: z.string().min(1),
  name: z.string().max(200),
  createdAt: z.string(),
  ref: mediaRef,
});

export const decodeMedia = (id: string, data: unknown): MediaAsset => parseStored(mediaAssetSchema, data, `media/${id}`);
export const encodeMedia = (asset: MediaAsset): Record<string, unknown> => parseStored(mediaAssetSchema, asset, `media/${asset.id}`);
