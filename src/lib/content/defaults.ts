import { DEFAULT_APPEARANCE } from "@/lib/theme/presets";
import {
  SEO_PAGES,
  startingFocuses,
  SUGGESTED_CATEGORIES,
  type Category,
  type ContentSnapshot,
  type LocalizedText,
  type Profile,
  type SeoEntry,
  type SiteConfig,
} from "@/lib/validation/content";

export const emptyText = (): LocalizedText => ({ en: "", id: "" });

/**
 * Describes exactly what the built-in analytics does (see docs/analytics-and-privacy.md).
 * If the analytics behaviour changes, this text must change with it.
 */
export const SUGGESTED_PRIVACY_NOTICE: LocalizedText = {
  en: "This site counts page views in aggregate to see which pages are read. Each view adds one to a daily counter for that page. If you opened this site through a link sent with a job application, the site also counts that the link was opened, on which day it was last opened, and which projects were viewed through it. The site sets no cookies and does not store your IP address, browser details or anything that identifies you. A page view is not a unique visitor. Your IP address is used briefly in server memory to limit abuse and is then discarded. If your browser sends Do Not Track or Global Privacy Control, your visit is not counted.",
  id: "Situs ini menghitung jumlah tampilan halaman secara agregat untuk mengetahui halaman mana yang dibaca. Setiap tampilan menambah satu pada penghitung harian halaman tersebut. Jika Anda membuka situs ini melalui tautan yang dikirim bersama lamaran kerja, situs ini juga menghitung berapa kali tautan itu dibuka, hari terakhir tautan itu dibuka, dan proyek mana yang dilihat melalui tautan tersebut. Situs ini tidak memasang cookie dan tidak menyimpan alamat IP, detail peramban, atau informasi apa pun yang dapat mengidentifikasi Anda. Satu tampilan halaman bukan satu pengunjung unik. Alamat IP Anda digunakan sebentar di memori server untuk membatasi penyalahgunaan, lalu dibuang. Jika peramban Anda mengirim Do Not Track atau Global Privacy Control, kunjungan Anda tidak dihitung.",
};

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
    contact: { email: "", phone: "", location: emptyText(), wechat: "" },
    languages: [],
  };
}

export function emptySiteConfig(): SiteConfig {
  return {
    siteName: "",
    appearance: { ...DEFAULT_APPEARANCE },
    categories: defaultCategories(),
    focuses: startingFocuses(),
    seo: {
      titleTemplate: "%s",
      description: emptyText(),
      ogImage: null,
      pages: Object.fromEntries(SEO_PAGES.map((p) => [p, emptySeoEntry()])) as SiteConfig["seo"]["pages"],
    },
    privacy: { noticeEnabled: true, notice: { ...SUGGESTED_PRIVACY_NOTICE } },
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
    certifications: [],
  };
}
