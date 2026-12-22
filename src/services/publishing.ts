import {
  contentSnapshotSchema,
  type ContentSnapshot,
  type LocalizedText,
} from "@/lib/validation/content";
import { checkContrast } from "@/lib/theme/derive";

export type PublishIssue = {
  level: "error" | "warning";
  area: string;
  message: string;
};

const empty = (v: LocalizedText) => !v.en.trim();

/** Validates a whole draft before it may become an immutable published version. */
export function validateForPublish(draft: ContentSnapshot): PublishIssue[] {
  const issues: PublishIssue[] = [];

  const parsed = contentSnapshotSchema.safeParse(draft);
  if (!parsed.success) {
    for (const i of parsed.error.issues.slice(0, 20)) {
      issues.push({ level: "error", area: i.path.slice(0, 2).join(" / ") || "content", message: i.message });
    }
    return issues;
  }

  const { profile, siteConfig, projects } = draft;
  if (!profile.fullName.trim()) issues.push({ level: "error", area: "Profile", message: "Full name is required." });
  if (empty(profile.title)) issues.push({ level: "error", area: "Profile", message: "Professional title (English) is required." });
  if (empty(profile.intro)) issues.push({ level: "error", area: "Profile", message: "Introduction (English) is required." });
  if (!siteConfig.siteName.trim()) issues.push({ level: "error", area: "Settings", message: "Website name is required." });

  const categoryIds = new Set(siteConfig.categories.map((c) => c.id));
  const slugs = new Map<string, string>();
  for (const p of projects) {
    if (p.visibility === "visible" && !categoryIds.has(p.category)) {
      issues.push({ level: "error", area: "Projects", message: `Project "${p.slug}" uses a category that no longer exists.` });
    }
    if (slugs.has(p.slug)) issues.push({ level: "error", area: "Projects", message: `Duplicate slug "${p.slug}".` });
    slugs.set(p.slug, p.id);
    if (p.visibility === "visible") {
      if (empty(p.title)) issues.push({ level: "error", area: "Projects", message: `Visible project "${p.slug}" needs an English title.` });
      if (empty(p.summary)) issues.push({ level: "error", area: "Projects", message: `Visible project "${p.slug}" needs an English summary.` });
    }
  }

  for (const c of checkContrast(siteConfig.appearance)) {
    issues.push({ level: c.level === "error" ? "error" : "warning", area: "Appearance", message: c.message });
  }

  if (!projects.some((p) => p.visibility === "visible")) {
    issues.push({ level: "warning", area: "Projects", message: "No visible projects. The Projects page will show an empty state." });
  }
  const missingId = projects.filter((p) => p.visibility === "visible" && !p.title.id.trim()).length;
  if (missingId > 0) {
    issues.push({ level: "warning", area: "Translations", message: `${missingId} visible project(s) have no Indonesian title and will fall back to English.` });
  }
  if (!profile.intro.id.trim()) {
    issues.push({ level: "warning", area: "Translations", message: "Profile introduction has no Indonesian text." });
  }

  return issues;
}

/* ---------------------------------------------------------------- *
 * Change detection between draft and the active published version
 * ---------------------------------------------------------------- */

function stable(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

export type EntityState = "new" | "modified" | "unchanged";

export type ChangeSummary = {
  profile: boolean;
  siteConfig: boolean;
  projects: Record<string, EntityState>;
  removedProjects: number;
  experience: boolean;
  education: boolean;
  skills: boolean;
  certifications: boolean;
  total: number;
};

/**
 * What a publish would actually write. Hidden projects stay in the draft only,
 * so they never reach the published snapshot or the public site.
 */
export function toPublishedSnapshot(draft: ContentSnapshot): ContentSnapshot {
  return {
    ...draft,
    projects: [...draft.projects].filter((p) => p.visibility === "visible").sort((a, b) => a.order - b.order),
  };
}

/**
 * Draft projects that survive "Discard draft". Hidden projects are never part of
 * a published version, so resetting to that version would destroy the only copy.
 * A hidden project that is live is not kept: it goes back to its live content.
 */
export function projectsKeptOnDiscard<T extends { id: string; visibility: unknown }>(draft: T[], published: { id: string }[]): T[] {
  const live = new Set(published.map((p) => p.id));
  return draft.filter((p) => p.visibility === "hidden" && !live.has(p.id));
}

export function summarizeChanges(fullDraft: ContentSnapshot, published: ContentSnapshot | null): ChangeSummary {
  // Compare what would be published, so hidden projects never count as pending changes.
  const draft = toPublishedSnapshot(fullDraft);
  if (!published) {
    return {
      profile: true,
      siteConfig: true,
      projects: Object.fromEntries(draft.projects.map((p) => [p.id, "new" as EntityState])),
      removedProjects: 0,
      experience: draft.experience.length > 0,
      education: draft.education.length > 0,
      skills: draft.skills.length > 0,
      certifications: draft.certifications.length > 0,
      total: 3 + draft.projects.length,
    };
  }
  const pubById = new Map(published.projects.map((p) => [p.id, p]));
  const projects: Record<string, EntityState> = {};
  for (const p of draft.projects) {
    const prev = pubById.get(p.id);
    projects[p.id] = !prev ? "new" : stable(prev) === stable(p) ? "unchanged" : "modified";
  }
  const draftIds = new Set(draft.projects.map((p) => p.id));
  const removedProjects = published.projects.filter((p) => !draftIds.has(p.id)).length;

  const profile = stable(draft.profile) !== stable(published.profile);
  const siteConfig = stable(draft.siteConfig) !== stable(published.siteConfig);
  const experience = stable(draft.experience) !== stable(published.experience);
  const education = stable(draft.education) !== stable(published.education);
  const skills = stable(draft.skills) !== stable(published.skills);

  const certifications = stable(draft.certifications) !== stable(published.certifications);

  const projectChanges = Object.values(projects).filter((s) => s !== "unchanged").length + removedProjects;
  const total = [profile, siteConfig, experience, education, skills, certifications].filter(Boolean).length + projectChanges;
  return { profile, siteConfig, projects, removedProjects, experience, education, skills, certifications, total };
}
