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

/** Absolute https URL, or empty when unset. */
export const optionalHttpsUrl = z.union([
  z.literal(""),
  z
    .string()
    .max(2048)
    .refine((v) => /^https:\/\/[^\s]+$/i.test(v), "Use a full https:// URL"),
]);

/** Per-page or per-project search metadata. Empty fields fall back to generated values. */
export const seoEntrySchema = z.object({
  title: localizedText,
  description: localizedText,
  canonicalUrl: optionalHttpsUrl,
});
export type SeoEntry = z.infer<typeof seoEntrySchema>;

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

export const BADGE_COLORS = ["accent", "cool", "muted"] as const;
export type BadgeColor = (typeof BADGE_COLORS)[number];

/** Spoken languages, on the scale recruiters know from LinkedIn. Lowest first. */
export const LANGUAGE_LEVELS = ["elementary", "limited-working", "professional-working", "full-professional", "native"] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];
export const languageSkillSchema = z.object({
  id: z.string(),
  name: localizedText,
  level: z.enum(LANGUAGE_LEVELS),
});
export type LanguageSkill = z.infer<typeof languageSkillSchema>;
export const profileSchema = z.object({
  fullName: z.string().max(120),
  title: localizedText,
  subtitle: localizedText,
  intro: localizedText,
  bio: localizedText,
  portrait: mediaRef.nullable(),
  showPortrait: z.boolean(),
  statusBadge: z.object({
    enabled: z.boolean(),
    text: localizedText,
    /** Semantic token, never a raw color. */
    color: z.enum(BADGE_COLORS),
  }),
  /** Optional, separate from the status badge. Never implied by it. */
  availability: z.object({ enabled: z.boolean(), text: localizedText }),
  contactCta: z.object({ heading: localizedText, body: localizedText }),
  social: z.array(socialLink).max(12),
  contact: z.object({
    email: z.union([z.literal(""), z.email().max(200)]),
    /** Also the WhatsApp number: the site links it to a WhatsApp chat. */
    phone: z.string().max(40),
    location: localizedText,
    /** WeChat ID. Added later: content saved before it has none. */
    wechat: z.string().trim().max(40).regex(/^[A-Za-z0-9_-]*$/, "Letters, numbers, - and _ only").default(""),
  }),
  /** Shown with the skills. Added later: content saved before it has none. */
  languages: z.array(languageSkillSchema).max(20).default(() => []),
});
export type Profile = z.infer<typeof profileSchema>;

/* ---------------------------------------------------------------- *
 * Projects and case studies
 * ---------------------------------------------------------------- */

/** Categories are managed in the admin. These are only the suggested starting set. */
export const SUGGESTED_CATEGORIES = [
  { id: "ios", en: "iOS Development", id_: "Pengembangan iOS" },
  { id: "software", en: "Software Engineering", id_: "Rekayasa Perangkat Lunak" },
  { id: "ai-ml", en: "AI / Machine Learning", id_: "AI / Pembelajaran Mesin" },
  { id: "web", en: "Web Development", id_: "Pengembangan Web" },
  { id: "experiments", en: "Experiments", id_: "Eksperimen" },
  { id: "side-projects", en: "Side Projects", id_: "Proyek Sampingan" },
] as const;

export const categorySchema = z.object({
  id: slugSchema,
  name: localizedText,
  order: z.number().int().nonnegative(),
});
export type Category = z.infer<typeof categorySchema>;

/**
 * Role-focused views (/?focus=ios). The id is the code used in links, so it never
 * changes once saved. Empty hero texts fall back to the profile.
 */
export const focusSchema = z.object({
  id: slugSchema,
  name: localizedText,
  title: localizedText,
  subtitle: localizedText,
  intro: localizedText,
  order: z.number().int().nonnegative(),
});
export type Focus = z.infer<typeof focusSchema>;

/** The focuses a site starts with. Content saved before focuses existed gets them too. */
export function startingFocuses(): Focus[] {
  const empty = () => ({ en: "", id: "" });
  return [
    { id: "ios", name: { en: "iOS Developer", id: "Pengembang iOS" }, title: empty(), subtitle: empty(), intro: empty(), order: 0 },
    { id: "software", name: { en: "Software Engineer", id: "Insinyur Perangkat Lunak" }, title: empty(), subtitle: empty(), intro: empty(), order: 1 },
  ];
}

/** Focus ids a project or skill is tagged with. Ids of deleted focuses are ignored. */
const focusTags = z.array(slugSchema).max(12);

export const APP_DEVICES = ["iphone", "ipad", "website"] as const;
export type AppDevice = (typeof APP_DEVICES)[number];

/** An app screenshot: an image, with an optional caption shown under it in the App preview. */
export const screenshotSchema = mediaRef
  .extend({ caption: z.object({ en: z.string().max(280), id: z.string().max(280) }).default(() => ({ en: "", id: "" })) })
  .refine((m) => m.type === "image", "Screenshots must be images");
export type Screenshot = z.infer<typeof screenshotSchema>;

/** Everything is optional: an empty showcase shows nothing on the project page. */
export const appShowcaseSchema = z.object({
  device: z.enum(APP_DEVICES),
  // Added later: the default keeps content saved before this field loading.
  icon: mediaRef.refine((m) => m.type === "image", "The icon must be an image").nullable().default(null),
  // Each screenshot can have a short caption under it. Optional: added later, so older screenshots have none.
  screenshots: z.array(screenshotSchema).max(12),
  demoVideo: mediaRef.refine((m) => m.type === "video", "The demo must be a video").nullable(),
  appStoreUrl: z.union([
    z.literal(""),
    z.string().max(2048).regex(/^https:\/\/apps\.apple\.com\/\S*\/id\d+([/?#]\S*)?$/, "Use the App Store link, such as https://apps.apple.com/app/name/id123456789"),
  ]),
  testFlightUrl: z.union([
    z.literal(""),
    z.string().max(2048).regex(/^https:\/\/testflight\.apple\.com\/join\/[A-Za-z0-9]+\/?$/, "Use the public TestFlight link, such as https://testflight.apple.com/join/AbCd1234"),
  ]),
});
export type AppShowcase = z.infer<typeof appShowcaseSchema>;

export const emptyAppShowcase = (): AppShowcase => ({ device: "iphone", icon: null, screenshots: [], demoVideo: null, appStoreUrl: "", testFlightUrl: "" });

/** The numeric App Store id in a link such as https://apps.apple.com/app/name/id123456789. */
export function appStoreId(url: string): string | null {
  return /\/id(\d+)(?:[/?#]|$)/.exec(url)?.[1] ?? null;
}

export const PROJECT_TYPES = ["project", "side"] as const;
export type ProjectType = (typeof PROJECT_TYPES)[number];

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

/** A headline figure or achievement of a project, such as "#1" and "Paid Productivity Apps". */
export const highlightSchema = z.object({
  id: z.string(),
  value: z.string().max(40),
  label: localizedText,
});
export type Highlight = z.infer<typeof highlightSchema>;

export const projectSchema = z.object({
  id: z.string(),
  slug: slugSchema,
  visibility: z.enum(["visible", "hidden"]),
  featured: z.boolean(),
  order: z.number().int().nonnegative(),
  /** "project" appears under Projects in the admin, "side" under Side projects. Both are public. */
  type: z.enum(PROJECT_TYPES),
  category: slugSchema,
  technologies: z.array(z.string().min(1).max(40)).max(30),
  /** Heading over the technologies list, such as "Skills" for a project without code. Empty uses "Technologies". Added later. */
  technologiesLabel: localizedText.default(() => ({ en: "", id: "" })),
  year: z.number().int().min(1990).max(2100).nullable(),
  title: localizedText,
  summary: localizedText,
  role: localizedText,
  links: z.array(z.object({ id: z.string(), label: localizedText, url: safeLink })).max(12),
  seo: seoEntrySchema,
  thumbnail: mediaRef.nullable(),
  sections: z.array(sectionSchema).max(24),
  // Added later: the defaults keep content saved before these fields loading.
  focuses: focusTags.default(() => []),
  app: appShowcaseSchema.default(emptyAppShowcase),
  // Added later, with the same kind of default.
  highlights: z.array(highlightSchema).max(8).default(() => []),
  /** What came of the project, one per line. */
  outcomes: localizedText.default(() => ({ en: "", id: "" })),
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
    .array(z.object({ id: z.string(), name: z.string().min(1).max(60), level: localizedText, focuses: focusTags.default(() => []) }))
    .max(60),
});
export type SkillCategory = z.infer<typeof skillCategorySchema>;

/* ---------------------------------------------------------------- *
 * Certifications and awards
 * ---------------------------------------------------------------- */

export const CERTIFICATION_KINDS = ["certification", "award"] as const;
export type CertificationKind = (typeof CERTIFICATION_KINDS)[number];

export const certificationSchema = z
  .object({
    id: z.string(),
    kind: z.enum(CERTIFICATION_KINDS),
    title: localizedText.refine((t) => t.en.trim().length > 0, { message: "English title is required", path: ["en"] }),
    issuer: z.string().min(1, "Issuer is required").max(160),
    date: yearMonth,
    /** Optional page where the credential can be checked. */
    url: optionalHttpsUrl,
    image: mediaRef.refine((m) => m.type === "image", "The certificate must be an image").nullable(),
    /** The administrator confirmed that the image shows nothing private. Required to attach one. */
    imageChecked: z.boolean(),
    showOnHome: z.boolean(),
    order: z.number().int().nonnegative(),
  })
  .refine((c) => !c.image || c.imageChecked, { message: "Confirm that the image is safe to make public", path: ["imageChecked"] });
export type Certification = z.infer<typeof certificationSchema>;

/* ---------------------------------------------------------------- *
 * Site configuration, appearance, resume
 * ---------------------------------------------------------------- */

export const SEO_PAGES = ["home", "projects", "about", "contact", "resume"] as const;
export type SeoPage = (typeof SEO_PAGES)[number];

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
  /** Offer the Indonesian version of the site. Added later: content saved before it keeps Indonesian on. */
  showIndonesian: z.boolean().default(true),
  /** "grid" looked the same as "nodes" and is no longer offered. Kept so saved versions that use it still load. */
  heroVisual: z.enum(["nodes", "grid", "phone", "none"]),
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
  categories: z.array(categorySchema).max(30),
  focuses: z.array(focusSchema).max(12).default(startingFocuses),
  seo: z.object({
    titleTemplate: z.string().max(120),
    description: localizedText,
    ogImage: mediaRef.nullable(),
    pages: z.object({
      home: seoEntrySchema,
      projects: seoEntrySchema,
      about: seoEntrySchema,
      contact: seoEntrySchema,
      resume: seoEntrySchema,
    }),
  }),
  privacy: z.object({ noticeEnabled: z.boolean(), notice: localizedText }),
  analyticsEnabled: z.boolean(),
  /** Resume shown to English visitors (and the fallback for every language). */
  resume: resumeSchema.nullable(),
  /** Optional Indonesian version. */
  resumeId: resumeSchema.nullable(),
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
  // Added later: content published before it has none.
  certifications: z.array(certificationSchema).max(100).default(() => []),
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
