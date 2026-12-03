import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import type { Locale, Profile } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";

/** Optional availability line. Shown only when the administrator enabled it and wrote text. */
export function AvailabilityNote({ profile, locale }: { profile: Profile; locale: Locale }) {
  const { availability } = profile;
  const text = availability.enabled ? loc(availability.text, locale).trim() : "";
  if (!text) return null;
  const t = getT(locale, "contact");
  return (
    <p className="mb-6 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm">
      <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted">{t("availability")}</span>
      <span className="text-foreground">{text}</span>
    </p>
  );
}

export function hasContactMethods(profile: Profile): boolean {
  return !!(profile.contact.email || profile.contact.phone || hasText(profile.contact.location) || profile.social.length);
}

/** Renders only the contact channels that are configured. Never empty links. */
export function ContactMethods({ profile, locale }: { profile: Profile; locale: Locale }) {
  const t = getT(locale, "contact");
  const { contact, social } = profile;
  const rows: { key: string; icon: typeof Mail; label: string; value: string; href?: string }[] = [];
  if (contact.email) rows.push({ key: "email", icon: Mail, label: t("email"), value: contact.email, href: `mailto:${contact.email}` });
  if (contact.phone) rows.push({ key: "phone", icon: Phone, label: t("phone"), value: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, "")}` });
  if (hasText(contact.location)) rows.push({ key: "loc", icon: MapPin, label: t("location"), value: loc(contact.location, locale) });

  if (rows.length === 0 && social.length === 0) return null;

  return (
    <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
      {rows.map(({ key, icon: Icon, label, value, href }) => {
        const body = (
          <>
            <Icon className="size-4 text-muted" aria-hidden />
            <span className="mt-4 block font-mono text-[0.6875rem] uppercase tracking-wider text-muted">{label}</span>
            <span className="mt-1 block break-words text-base text-foreground">{value}</span>
          </>
        );
        return href ? (
          <a key={key} href={href} className="block bg-surface p-6 transition-colors duration-[var(--duration-base)] hover:bg-elevated">
            {body}
          </a>
        ) : (
          <div key={key} className="bg-surface p-6">
            {body}
          </div>
        );
      })}
      {social.map((s) => (
        <a
          key={s.id}
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-start justify-between bg-surface p-6 transition-colors duration-[var(--duration-base)] hover:bg-elevated"
        >
          <span>
            <span className="block font-mono text-[0.6875rem] uppercase tracking-wider text-muted">{s.kind}</span>
            <span className="mt-1 block text-base text-foreground">{s.label}</span>
          </span>
          <ArrowUpRight className="size-4 text-muted transition-transform duration-[var(--duration-base)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-text" aria-hidden />
        </a>
      ))}
    </div>
  );
}
