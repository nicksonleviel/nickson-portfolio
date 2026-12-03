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
  saveResume(resume: Resume | null): Promise<void>;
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
  /** Discards all draft edits and resets the draft to the active published version. */
  discardDraft(): Promise<void>;
}

export type VersionRecord = VersionMeta & { active: boolean };

export interface PublishingStore {
  /** Creates an immutable version from the current draft and activates it. */
  createAndActivateVersion(note: string): Promise<VersionMeta>;
  listVersions(): Promise<VersionRecord[]>;
  getVersion(id: string): Promise<PublishedContent | null>;
  /** Moves the active pointer to an existing, ready version. */
  activateVersion(id: string): Promise<VersionMeta>;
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
  getReport(rangeDays: 7 | 30): Promise<AnalyticsReport>;
}

export type Repositories = PublishedReader & DraftStore & PublishingStore & MediaStore & AnalyticsStore;
