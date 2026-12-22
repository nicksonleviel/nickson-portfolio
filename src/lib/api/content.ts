import { getT } from "@/i18n/messages";
import { resumeFor } from "@/lib/content/resume";
import { imageSrc, videoPoster, videoSrc } from "@/lib/cloudinary/urls";
import { categoryName } from "@/lib/i18n/categories";
import { socialName } from "@/lib/i18n/labels";
import { lines, loc, locRich } from "@/lib/i18n/localize";
import { getSiteUrl, pageUrl } from "@/lib/seo/site";
import type { Block, ContentSnapshot, Locale, MediaRef, Project, PublishedContent, Section } from "@/lib/validation/content";
import { toMarkdown } from "./markdown";

/*
 * The JSON sent by /api/v1/content. Every field is listed here by hand, so a new
 * field in the admin is never exposed by accident. It contains only what visitors
 * can already see. Apps depend on this shape: add fields freely, but removing or
 * renaming one needs a new version (/api/v2).
 */

const byOrder = <T extends { order: number }>(list: T[]) => [...list].sort((a, b) => a.order - b.order);
const absolute = (url: string) => (url.startsWith("/") ? `${getSiteUrl()}${url}` : url);

function image(media: MediaRef, locale: Locale) {
  return { url: absolute(imageSrc(media.url, 1600)), width: media.width ?? null, height: media.height ?? null, alt: loc(media.alt, locale) };
}

function video(media: MediaRef, locale: Locale) {
  return {
    url: absolute(videoSrc(media.url)),
    posterUrl: videoPoster(media.url) || null,
    width: media.width ?? null,
    height: media.height ?? null,
    durationSeconds: media.durationSec ?? null,
    alt: loc(media.alt, locale),
  };
}

/** Blocks without content return null, as on the website. */
function block(b: Block, locale: Locale) {
  switch (b.type) {
    case "richText": {
      const markdown = toMarkdown(locRich(b.content, locale));
      return markdown ? { type: "text" as const, markdown } : null;
    }
    case "code":
      return b.code.trim() ? { type: "code" as const, language: b.language, code: b.code, caption: loc(b.caption, locale) } : null;
    case "metrics": {
      const items = b.items.filter((i) => i.value.trim()).map((i) => ({ value: i.value, label: loc(i.label, locale) }));
      return items.length ? { type: "metrics" as const, items } : null;
    }
    case "links": {
      const items = b.items.filter((l) => l.url).map((l) => link(l, locale));
      return items.length ? { type: "links" as const, items } : null;
    }
    case "image":
      return b.media ? { type: "images" as const, images: [image(b.media, locale)], caption: loc(b.caption, locale) } : null;
    case "gallery":
      return b.items.length ? { type: "images" as const, images: b.items.map((m) => image(m, locale)), caption: "" } : null;
    case "video":
      return b.media ? { type: "video" as const, video: video(b.media, locale), caption: loc(b.caption, locale) } : null;
  }
}

const link = (l: { label: { en: string; id: string }; url: string }, locale: Locale) => ({ label: loc(l.label, locale) || l.url, url: absolute(l.url) });

function section(s: Section, locale: Locale) {
  const blocks = s.blocks.map((b) => block(b, locale)).filter((b) => b !== null);
  return s.hidden || blocks.length === 0 ? [] : [{ id: s.id, kind: s.kind, title: loc(s.title, locale) || getT(locale, "projects")(`sections.${s.kind}`), blocks }];
}

function project(p: Project, content: ContentSnapshot, locale: Locale) {
  return {
    id: p.id,
    slug: p.slug,
    url: pageUrl(locale, `/projects/${p.slug}`),
    title: loc(p.title, locale),
    summary: loc(p.summary, locale),
    role: loc(p.role, locale),
    type: p.type,
    category: { id: p.category, name: categoryName(content.siteConfig.categories, p.category, locale) },
    year: p.year,
    featured: p.featured,
    technologies: p.technologies,
    highlights: p.highlights.filter((h) => h.value.trim() || loc(h.label, locale)).map((h) => ({ value: h.value, label: loc(h.label, locale) })),
    outcomes: lines(loc(p.outcomes, locale)),
    focuses: knownFocuses(p.focuses, content),
    thumbnail: p.thumbnail ? image(p.thumbnail, locale) : null,
    links: p.links.map((l) => link(l, locale)),
    app: {
      device: p.app.device,
      appStoreUrl: p.app.appStoreUrl || null,
      testFlightUrl: p.app.testFlightUrl || null,
      icon: p.app.icon ? image(p.app.icon, locale) : null,
      screenshots: p.app.screenshots.map((m) => image(m, locale)),
      demoVideo: p.app.demoVideo ? video(p.app.demoVideo, locale) : null,
    },
    sections: p.sections.flatMap((s) => section(s, locale)),
  };
}

const knownFocuses = (ids: string[], content: ContentSnapshot) => ids.filter((id) => content.siteConfig.focuses.some((f) => f.id === id));

export function toApiContent({ version, content }: PublishedContent, locale: Locale) {
  const { profile, siteConfig } = content;
  const resume = resumeFor(siteConfig, locale);
  return {
    version: version.number,
    publishedAt: version.createdAt,
    locale,
    profile: {
      name: profile.fullName,
      title: loc(profile.title, locale),
      subtitle: loc(profile.subtitle, locale),
      intro: loc(profile.intro, locale),
      bio: loc(profile.bio, locale),
      status: (profile.statusBadge.enabled && loc(profile.statusBadge.text, locale)) || null,
      availability: (profile.availability.enabled && loc(profile.availability.text, locale)) || null,
      portrait: profile.showPortrait && profile.portrait ? image(profile.portrait, locale) : null,
      email: profile.contact.email || null,
      phone: profile.contact.phone || null,
      location: loc(profile.contact.location, locale) || null,
      social: profile.social.map((s) => ({ kind: s.kind, name: socialName(s), label: s.label, url: s.url })),
    },
    resume: resume ? { fileName: resume.fileName, url: absolute(resume.url), sizeBytes: resume.sizeBytes } : null,
    focuses: byOrder(siteConfig.focuses).map((f) => ({ id: f.id, name: loc(f.name, locale) })),
    projects: byOrder(content.projects.filter((p) => p.visibility === "visible")).map((p) => project(p, content, locale)),
    experience: byOrder(content.experience).map((e) => ({
      id: e.id,
      organization: e.organization,
      role: loc(e.role, locale),
      employmentType: e.employmentType,
      location: loc(e.location, locale) || null,
      startDate: e.startDate,
      endDate: e.current ? null : e.endDate,
      current: e.current || !e.endDate,
      highlights: lines(loc(e.description, locale)),
      technologies: e.technologies,
    })),
    education: byOrder(content.education).map((e) => ({
      id: e.id,
      institution: e.institution,
      degree: loc(e.degree, locale),
      field: loc(e.field, locale),
      startDate: e.startDate,
      endDate: e.current ? null : e.endDate,
      current: e.current || !e.endDate,
      description: loc(e.description, locale),
      achievements: lines(loc(e.achievements, locale)),
    })),
    certifications: byOrder(content.certifications).map((c) => ({
      id: c.id,
      kind: c.kind,
      title: loc(c.title, locale),
      issuer: c.issuer,
      date: c.date,
      url: c.url || null,
      image: c.image ? image(c.image, locale) : null,
    })),
    skills: byOrder(content.skills)
      .filter((c) => c.skills.length > 0)
      .map((c) => ({
        id: c.id,
        name: loc(c.name, locale),
        description: loc(c.description, locale),
        skills: c.skills.map((s) => ({ id: s.id, name: s.name, level: loc(s.level, locale) || null, focuses: knownFocuses(s.focuses, content) })),
      })),
  };
}
