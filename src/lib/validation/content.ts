import { z } from "zod";

/* ---------------------------------------------------------------- *
 * Shared primitives
 * ---------------------------------------------------------------- */

export const LOCALES = ["en", "id"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const localizedText = z.object({
  en: z.string().max(8000),
  id: z.string().max(8000),
});
export type LocalizedText = z.infer<typeof localizedText>;

export const slugSchema = z
  .string()
  .min(1, "Slug is required")
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

export const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit HEX value such as #DC343B");

/** Only http(s), mailto and tel for outbound links. */
export const safeLink = z
  .string()
  .max(2048)
  .refine((v) => /^(https?:\/\/|mailto:|tel:)/i.test(v), "Use an http(s), mailto or tel link");

/** Media URLs: https, same-origin path, or (dev prototype only) an image data URL. */
export const safeMediaUrl = z
  .string()
  .max(3_000_000)
  .refine(
    (v) => /^https:\/\//i.test(v) || v.startsWith("/") || /^data:(image|application\/pdf)/i.test(v),
    "Media must be an https URL or uploaded asset",
  );

const yearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

/* ---------------------------------------------------------------- *
 * Rich text: allow-listed Tiptap JSON, never raw HTML
 * ---------------------------------------------------------------- */

const NODE_TYPES = [
  "doc",
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "codeBlock",
  "hardBreak",
  "horizontalRule",
  "text",
] as const;
const MARK_TYPES = ["bold", "italic", "strike", "code", "link"] as const;

export type RichNode = {
  type: (typeof NODE_TYPES)[number];
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  text?: string;
  marks?: { type: (typeof MARK_TYPES)[number]; attrs?: Record<string, unknown> }[];
};

const richNode: z.ZodType<RichNode> = z.lazy(() =>
  z.object({
    type: z.enum(NODE_TYPES),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(richNode).max(500).optional(),
    text: z.string().max(20000).optional(),
    marks: z
      .array(
        z.object({
          type: z.enum(MARK_TYPES),
          attrs: z.record(z.string(), z.unknown()).optional(),
        }),
      )
      .max(8)
      .optional(),
  }),
);

function hasUnsafeLink(node: RichNode): boolean {
  if (node.marks?.some((m) => m.type === "link" && !/^(https?:\/\/|mailto:)/i.test(String(m.attrs?.href ?? "")))) {
    return true;
  }
  return node.content?.some(hasUnsafeLink) ?? false;
}

export const richDoc = richNode.refine((n) => n.type === "doc" && !hasUnsafeLink(n), "Invalid rich text document");
export type RichDoc = z.infer<typeof richDoc>;

export const localizedRich = z.object({
  en: richDoc.nullable(),
  id: richDoc.nullable(),
});
export type LocalizedRich = z.infer<typeof localizedRich>;

/* ---------------------------------------------------------------- *
 * Media reference (Cloudinary metadata later; URL-based in prototype)
 * ---------------------------------------------------------------- */

export const mediaRef = z.object({
  id: z.string().min(1),
  type: z.enum(["image", "video"]),
  url: safeMediaUrl,
  publicId: z.string().optional(),
  format: z.string().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  bytes: z.number().int().nonnegative().optional(),
  durationSec: z.number().nonnegative().optional(),
  alt: localizedText,
});
export type MediaRef = z.infer<typeof mediaRef>;

/* ---------------------------------------------------------------- *
 * Profile
 * ---------------------------------------------------------------- */

export const SOCIAL_KINDS = ["github", "linkedin", "x", "instagram", "youtube", "website", "other"] as const;

export const socialLink = z.object({
  id: z.string(),
  kind: z.enum(SOCIAL_KINDS),
  label: z.string().max(60),
  url: safeLink,
});
export type SocialLink = z.infer<typeof socialLink>;

export const profileSchema = z.object({
  fullName: z.string().max(120),
  title: localizedText,
  subtitle: localizedText,
  intro: localizedText,
  bio: localizedText,
  portrait: mediaRef.nullable(),
  showPortrait: z.boolean(),
  statusBadge: z.object({ enabled: z.boolean(), text: localizedText }),
  social: z.array(socialLink).max(12),
  contact: z.object({
    email: z.union([z.literal(""), z.email().max(200)]),
    phone: z.string().max(40),
    location: localizedText,
  }),
});
export type Profile = z.infer<typeof profileSchema>;

/* ---------------------------------------------------------------- *
 * Projects and case studies
 * ---------------------------------------------------------------- */

export const PROJECT_CATEGORIES = ["ios", "software", "ai-ml", "web", "experiments"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const SECTION_KINDS = [
  "overview",
  "problem",
  "role",
  "stack",
  "architecture",
  "challenges",
  "results",
  "media",
  "links",
  "custom",
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export const BLOCK_TYPES = ["richText", "code", "metrics", "links", "image", "gallery", "video"] as const;
export type BlockType = (typeof BLOCK_TYPES)[number];

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ id: z.string(), type: z.literal("richText"), content: localizedRich }),
  z.object({
    id: z.string(),
    type: z.literal("code"),
    language: z.string().max(30),
    code: z.string().max(20000),
    caption: localizedText,
  }),
  z.object({
    id: z.string(),
    type: z.literal("metrics"),
    items: z.array(z.object({ id: z.string(), value: z.string().max(40), label: localizedText })).max(8),
  }),
  z.object({
    id: z.string(),
    type: z.literal("links"),
    items: z.array(z.object({ id: z.string(), label: localizedText, url: safeLink })).max(12),
  }),
  z.object({ id: z.string(), type: z.literal("image"), media: mediaRef.nullable(), caption: localizedText }),
  z.object({ id: z.string(), type: z.literal("gallery"), items: z.array(mediaRef).max(24) }),
  z.object({ id: z.string(), type: z.literal("video"), media: mediaRef.nullable(), caption: localizedText }),
]);
export type Block = z.infer<typeof blockSchema>;

export const sectionSchema = z.object({
  id: z.string(),
  kind: z.enum(SECTION_KINDS),
  title: localizedText,
  hidden: z.boolean(),
  blocks: z.array(blockSchema).max(40),
});
export type Section = z.infer<typeof sectionSchema>;

export const projectSchema = z.object({
  id: z.string(),
  slug: slugSchema,
  visibility: z.enum(["visible", "hidden"]),
  featured: z.boolean(),
  order: z.number().int().nonnegative(),
  category: z.enum(PROJECT_CATEGORIES),
  technologies: z.array(z.string().min(1).max(40)).max(30),
  year: z.number().int().min(1990).max(2100).nullable(),
  title: localizedText,
  summary: localizedText,
  thumbnail: mediaRef.nullable(),
  sections: z.array(sectionSchema).max(24),
});
export type Project = z.infer<typeof projectSchema>;

/* ---------------------------------------------------------------- *
 * Experience, education, skills
 * ---------------------------------------------------------------- */

export const EMPLOYMENT_TYPES = ["internship", "full-time", "part-time", "contract", "freelance", "volunteer", "other"] as const;

export const experienceSchema = z.object({
  id: z.string(),
  organization: z.string().min(1, "Organization is required").max(120),
  role: localizedText,
  employmentType: z.enum(EMPLOYMENT_TYPES),
  location: localizedText,
  startDate: yearMonth,
  endDate: yearMonth.nullable(),
  current: z.boolean(),
  description: localizedText,
  technologies: z.array(z.string().min(1).max(40)).max(30),
  showOnHome: z.boolean(),
  order: z.number().int().nonnegative(),
});
export type Experience = z.infer<typeof experienceSchema>;

export const educationSchema = z.object({
  id: z.string(),
  institution: z.string().min(1, "Institution is required").max(160),
  degree: localizedText,
  field: localizedText,
  startDate: yearMonth,
  endDate: yearMonth.nullable(),
  current: z.boolean(),
  description: localizedText,
  achievements: localizedText,
  showOnHome: z.boolean(),
  order: z.number().int().nonnegative(),
});
export type Education = z.infer<typeof educationSchema>;

export const skillCategorySchema = z.object({
  id: z.string(),
  name: localizedText,
  description: localizedText,
  showOnHome: z.boolean(),
  order: z.number().int().nonnegative(),
  skills: z
    .array(z.object({ id: z.string(), name: z.string().min(1).max(60), level: localizedText }))
    .max(60),
});
export type SkillCategory = z.infer<typeof skillCategorySchema>;

/* ---------------------------------------------------------------- *
 * Site configuration, appearance, resume
 * ---------------------------------------------------------------- */

export const PRESETS = ["emerald", "arctic-crimson", "monochrome"] as const;
export type PresetId = (typeof PRESETS)[number];
export const MODES = ["dark", "light"] as const;
export type ModeId = (typeof MODES)[number];

export const appearanceSchema = z.object({
  preset: z.enum(PRESETS),
  mode: z.enum(MODES),
  customAccent: hexColor.nullable(),
  grid: z.boolean(),
  texture: z.boolean(),
  motion: z.enum(["off", "subtle", "normal"]),
  allowVisitorToggle: z.boolean(),
  heroVisual: z.enum(["nodes", "grid", "none"]),
});
export type Appearance = z.infer<typeof appearanceSchema>;

export const resumeSchema = z.object({
  fileName: z.string().max(200),
  url: safeMediaUrl,
  sizeBytes: z.number().int().nonnegative(),
  uploadedAt: z.string(),
});
export type Resume = z.infer<typeof resumeSchema>;

export const siteConfigSchema = z.object({
  siteName: z.string().max(120),
  appearance: appearanceSchema,
  seo: z.object({
    titleTemplate: z.string().max(120),
    description: localizedText,
  }),
  privacy: z.object({ noticeEnabled: z.boolean(), notice: localizedText }),
  analyticsEnabled: z.boolean(),
  resume: resumeSchema.nullable(),
});
export type SiteConfig = z.infer<typeof siteConfigSchema>;

/* ---------------------------------------------------------------- *
 * Snapshot (what draft and each published version contain)
 * ---------------------------------------------------------------- */

export const contentSnapshotSchema = z.object({
  profile: profileSchema,
  siteConfig: siteConfigSchema,
  projects: z.array(projectSchema),
  experience: z.array(experienceSchema),
  education: z.array(educationSchema),
  skills: z.array(skillCategorySchema),
});
export type ContentSnapshot = z.infer<typeof contentSnapshotSchema>;

export type VersionMeta = {
  id: string;
  number: number;
  createdAt: string;
  note: string;
  projectCount: number;
};

export type PublishedContent = { version: VersionMeta; content: ContentSnapshot };
