import { DEFAULT_APPEARANCE } from "@/lib/theme/presets";
import {
  SEO_PAGES,
  SUGGESTED_CATEGORIES,
  type Category,
  type ContentSnapshot,
  type LocalizedText,
  type Profile,
  type SeoEntry,
  type SiteConfig,
} from "@/lib/validation/content";

export const emptyText = (): LocalizedText => ({ en: "", id: "" });

export const emptySeoEntry = (): SeoEntry => ({ title: emptyText(), description: emptyText(), canonicalUrl: "" });

/** The suggested category set. The administrator can rename, remove or extend it. */
export function defaultCategories(): Category[] {
  return SUGGESTED_CATEGORIES.map((c, order) => ({ id: c.id, name: { en: c.en, id: c.id_ }, order }));
}

/** An empty profile. Contains no personal information. */
export function emptyProfile(): Profile {
  return {
    fullName: "",
    title: emptyText(),
    subtitle: emptyText(),
    intro: emptyText(),
    bio: emptyText(),
    portrait: null,
    showPortrait: false,
    statusBadge: { enabled: true, text: { en: "Live now", id: "Aktif sekarang" }, color: "accent" },
    availability: { enabled: false, text: emptyText() },
    contactCta: { heading: emptyText(), body: emptyText() },
    social: [],
    contact: { email: "", phone: "", location: emptyText() },
  };
}

export function emptySiteConfig(): SiteConfig {
  return {
    siteName: "",
    appearance: { ...DEFAULT_APPEARANCE },
    categories: defaultCategories(),
    seo: {
      titleTemplate: "%s",
      description: emptyText(),
      ogImage: null,
      pages: Object.fromEntries(SEO_PAGES.map((p) => [p, emptySeoEntry()])) as SiteConfig["seo"]["pages"],
    },
    privacy: { noticeEnabled: true, notice: emptyText() },
    analyticsEnabled: true,
    resume: null,
    resumeId: null,
  };
}

/** A brand-new site: nothing published, nothing invented. */
export function emptySnapshot(): ContentSnapshot {
  return {
    profile: emptyProfile(),
    siteConfig: emptySiteConfig(),
    projects: [],
    experience: [],
    education: [],
    skills: [],
  };
}
