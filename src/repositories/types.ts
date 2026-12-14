import type { ViewTarget } from "@/lib/analytics/paths";
import type {
  ContentSnapshot,
  Education,
  Experience,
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

export type Repositories = PublishedReader & DraftStore & PublishingStore & MediaStore & AnalyticsStore;
