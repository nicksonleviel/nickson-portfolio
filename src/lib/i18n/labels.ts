import { EMPLOYMENT_TYPES, type Locale, type SocialLink } from "@/lib/validation/content";

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

const EMPLOYMENT_LABELS: Record<EmploymentType, Record<Locale, string>> = {
  internship: { en: "Internship", id: "Magang" },
  "full-time": { en: "Full-Time", id: "Penuh Waktu" },
  "part-time": { en: "Part-Time", id: "Paruh Waktu" },
  contract: { en: "Contract", id: "Kontrak" },
  freelance: { en: "Freelance", id: "Freelance" },
  volunteer: { en: "Volunteer", id: "Sukarelawan" },
  other: { en: "Other", id: "Lainnya" },
};

/** Display text for an employment type: capitalized, never the raw stored value. */
export function employmentLabel(type: EmploymentType, locale: Locale): string {
  return EMPLOYMENT_LABELS[type]?.[locale] ?? EMPLOYMENT_LABELS[type]?.en ?? type;
}

const SOCIAL_NAMES: Record<Exclude<SocialLink["kind"], "other">, string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  x: "X",
  instagram: "Instagram",
  youtube: "YouTube",
  website: "Website",
};

/** The network's own name ("GitHub"), not the account's display name. Custom links keep their label. */
export function socialName(link: Pick<SocialLink, "kind" | "label">): string {
  return link.kind === "other" ? link.label : SOCIAL_NAMES[link.kind];
}
