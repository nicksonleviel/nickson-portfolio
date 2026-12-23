import { ArrowUpRight, AtSign, Briefcase, Camera, GitBranch, Globe, Link2, Mail, MessageCircle, MessagesSquare, Play, type LucideIcon } from "lucide-react";
import { whatsappUrl } from "@/lib/contact";
import type { Locale, Profile, SocialLink } from "@/lib/validation/content";
import { loc } from "@/lib/i18n/localize";
import { socialName } from "@/lib/i18n/labels";
import { getT } from "@/i18n/messages";
import { NewTab } from "@/components/shared/new-tab";
import { CopyButton } from "./copy-button";

/** Optional availability line. Shown only when the administrator enabled it and wrote text. */
export function AvailabilityNote({ profile, locale }: { profile: Profile; locale: Locale }) {
  const { availability } = profile;
  const text = availability.enabled ? loc(availability.text, locale).trim() : "";
  if (!text) return null;
  const t = getT(locale, "contact");
  return (
    <p className="mb-6 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-surface px-4 py-2.5 text-sm">
      <span className="font-mono font-medium text-[0.8125rem] uppercase tracking-wider text-muted">{t("availability")}</span>
      <span className="text-foreground">{text}</span>
    </p>
  );
}

/**
 * Every contact card shows an icon, so the grid never mixes cards with and without one.
 * The icon set has no brand logos, so each network gets a neutral symbol.
 */
const SOCIAL_ICONS: Record<SocialLink["kind"], LucideIcon> = {
  github: GitBranch,
  linkedin: Briefcase,
  x: AtSign,
  instagram: Camera,
  youtube: Play,
  website: Globe,
  other: Link2,
};

export function hasContactMethods(profile: Profile): boolean {
  return !!(profile.contact.email || profile.contact.phone || profile.contact.wechat || profile.social.length);
}

/** Renders only the contact channels that are configured. Never empty links. */
export function ContactMethods({ profile, locale }: { profile: Profile; locale: Locale }) {
  const t = getT(locale, "contact");
  const { contact, social } = profile;
  const rows: { key: string; icon: typeof Mail; label: string; value: string; href?: string; external?: boolean; copy?: string }[] = [];
  if (contact.email) rows.push({ key: "email", icon: Mail, label: t("email"), value: contact.email, href: `mailto:${contact.email}`, copy: t("copyEmail") });
  // The phone number is offered as WhatsApp: a chat, not a call.
  const whatsapp = whatsappUrl(contact.phone);
  if (contact.phone) rows.push({ key: "whatsapp", icon: MessageCircle, label: t("whatsapp"), value: contact.phone, href: whatsapp || undefined, external: true, copy: t("copyPhone") });
  // WeChat has no web link that opens a chat, so the ID is there to copy.
  if (contact.wechat) rows.push({ key: "wechat", icon: MessagesSquare, label: t("wechat"), value: contact.wechat, copy: t("copyWechat") });

  if (rows.length === 0 && social.length === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {rows.map(({ key, icon: Icon, label, value, href, external, copy }) => {
        const body = (
          <>
            <Icon className="size-4 text-muted transition-colors duration-[var(--duration-base)] group-hover:text-accent-text" aria-hidden />
            <span className="mt-4 block font-mono font-medium text-[0.8125rem] uppercase tracking-wider text-muted">{label}</span>
            <span className="mt-1 block break-words text-base text-foreground">{value}</span>
          </>
        );
        const copyButton = copy && <CopyButton value={value} labels={{ copy, copied: t("copied"), failed: t("copyFailed") }} className="absolute right-4 top-3.5" />;
        return href ? (
          <div key={key} className="lift-card relative rounded-xl">
            <a
              href={href}
              {...(external && { target: "_blank", rel: "noopener noreferrer" })}
              className="group block h-full rounded-xl bg-surface p-6 transition-colors duration-[var(--duration-base)] hover:bg-elevated"
            >
              {body}
              {external && <NewTab locale={locale} />}
            </a>
            {copyButton}
          </div>
        ) : (
          <div key={key} className="relative rounded-xl bg-surface p-6">
            {body}
            {copyButton}
          </div>
        );
      })}
      {social.map((s) => {
        const Icon = SOCIAL_ICONS[s.kind] ?? Link2;
        return (
          <a
            key={s.id}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="lift-card group block rounded-xl bg-surface p-6 hover:bg-elevated"
          >
            <span className="flex items-start justify-between">
              <Icon className="size-4 text-muted transition-colors duration-[var(--duration-base)] group-hover:text-accent-text" aria-hidden />
              <ArrowUpRight className="size-4 text-muted transition-transform duration-[var(--duration-base)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-text" aria-hidden />
            </span>
            <span className="mt-4 block font-mono font-medium text-[0.8125rem] uppercase tracking-wider text-muted">{socialName(s)}</span>
            {/* Often the same word as the line above. It is then drawn, and said once. */}
            {s.label.trim().toLowerCase() === socialName(s).toLowerCase() ? (
              <span aria-hidden data-text={s.label} className="mt-1 block break-words text-base text-foreground before:content-[attr(data-text)]" />
            ) : (
              <span className="mt-1 block break-words text-base text-foreground">{s.label}</span>
            )}
            <NewTab locale={locale} />
          </a>
        );
      })}
    </div>
  );
}
