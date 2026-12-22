import type { ViewTarget } from "@/lib/analytics/paths";
import type {
  Certification,
  ContentSnapshot,
  Education,
  Experience,
  Locale,
  MediaRef,
  Profile,
  Project,
  PublishedContent,
  Resume,
  SiteConfig,
  SkillCategory,
  VersionMeta,
} from "@/lib/validation/content";

/** "en" is the default resume. "id" is the optional Indonesian version. */
export type ResumeSlot = "en" | "id";

/** What the public site is allowed to read. */
export interface PublishedReader {
  /** The active published version, or null when nothing has been published. */
  getPublished(): Promise<PublishedContent | null>;
}

/** Mutable draft content. Never read by the public site. */
export interface DraftStore {
  getDraft(): Promise<ContentSnapshot>;
  saveProfile(profile: Profile): Promise<void>;
  saveSiteConfig(config: SiteConfig): Promise<void>;
  saveResume(slot: ResumeSlot, resume: Resume | null): Promise<void>;
  upsertProject(project: Project): Promise<void>;
  deleteProject(id: string): Promise<void>;
  reorderProjects(orderedIds: string[]): Promise<void>;
  upsertExperience(entry: Experience): Promise<void>;
  deleteExperience(id: string): Promise<void>;
  reorderExperience(orderedIds: string[]): Promise<void>;
  upsertEducation(entry: Education): Promise<void>;
  deleteEducation(id: string): Promise<void>;
  reorderEducation(orderedIds: string[]): Promise<void>;
  saveSkills(categories: SkillCategory[]): Promise<void>;
  upsertCertification(entry: Certification): Promise<void>;
  deleteCertification(id: string): Promise<void>;
  reorderCertifications(orderedIds: string[]): Promise<void>;
  /** Resets the draft to the active published version. Hidden projects that are not live are kept. */
  discardDraft(): Promise<void>;
}

export type VersionRecord = VersionMeta & { active: boolean };

export interface PublishingStore {
  /**
   * Creates an immutable version from the current draft and activates it.
   * The active pointer moves only after every snapshot write is verified.
   * `publishedBy` is recorded with the version.
   */
  createAndActivateVersion(note: string, publishedBy: string): Promise<VersionMeta>;
  listVersions(): Promise<VersionRecord[]>;
  getVersion(id: string): Promise<PublishedContent | null>;
  /** Moves the active pointer to an existing, ready version. */
  activateVersion(id: string, activatedBy: string): Promise<VersionMeta>;
}

export type MediaAsset = {
  id: string;
  name: string;
  createdAt: string;
  ref: MediaRef;
};

export interface MediaStore {
  listMedia(): Promise<MediaAsset[]>;
  addMedia(asset: MediaAsset): Promise<void>;
  updateMediaAlt(id: string, alt: MediaRef["alt"]): Promise<void>;
  deleteMedia(id: string): Promise<void>;
}

export type AnalyticsReport = {
  rangeDays: 7 | 30;
  totalViews: number;
  daily: { date: string; views: number }[];
  topPages: { path: string; views: number }[];
  topProjects: { slug: string; views: number }[];
  /** True when the numbers are generated for the prototype, not measured. */
  synthetic: boolean;
};

export interface AnalyticsStore {
  /** Adds one to the daily counters. Stores no identifier, address or browser detail. */
  recordView(target: ViewTarget): Promise<void>;
  getReport(rangeDays: 7 | 30): Promise<AnalyticsReport>;
}

/** A private link for one job application. Stored apart from the site's content, so it is never published. */
export type ApplicationLink = {
  code: string;
  /** Only shown in the admin. */
  label: string;
  /** Focus id, or empty for the normal site. */
  focus: string;
  locale: Locale;
  createdAt: string;
};

export type LinkReport = ApplicationLink & {
  visits: number;
  /** The day (UTC) of the last visit. */
  lastVisit: string | null;
  /** Times each project was opened, by slug. */
  projects: Record<string, number>;
};

export interface LinkStore {
  /** Newest first. */
  listLinks(): Promise<LinkReport[]>;
  /** Returns false when the code already exists. */
  createLink(link: ApplicationLink): Promise<boolean>;
  deleteLink(code: string): Promise<void>;
  /** Adds to the totals of an existing link. A code nobody created is ignored. */
  recordLinkView(code: string, view: { visit: boolean; slug?: string }): Promise<void>;
}

export type Repositories = PublishedReader & DraftStore & PublishingStore & MediaStore & AnalyticsStore & LinkStore;
