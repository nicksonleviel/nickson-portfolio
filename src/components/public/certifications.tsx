import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { loc } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";
import { CertificationGrid, type CertificationItem } from "./certification-grid";
import { Section } from "./section";
import { formatMonth } from "./timeline";

/** Certifications and awards. Renders nothing when there are none to show. */
export function CertificationsSection({ content, locale, homeOnly = false }: { content: ContentSnapshot; locale: Locale; homeOnly?: boolean }) {
  const t = getT(locale, "certifications");
  const items: CertificationItem[] = content.certifications
    .filter((c) => !homeOnly || c.showOnHome)
    .sort((a, b) => a.order - b.order)
    .map((c) => {
      const title = loc(c.title, locale);
      const alt = (c.image && loc(c.image.alt, locale)) || t("imageAlt", { title });
      return {
        id: c.id,
        kind: t(c.kind),
        title,
        issuer: c.issuer,
        date: formatMonth(c.date, locale),
        dateTime: c.date,
        url: c.url,
        // The checkbox is enforced on save; an unchecked image is never shown.
        image: c.image && c.imageChecked ? { ...c.image, alt: { en: alt, id: alt } } : null,
        viewLabel: t("view", { title }),
      };
    });
  if (items.length === 0) return null;

  return (
    <Section headingId="certifications-heading" eyebrow={t("eyebrow")} title={t("title")}>
      <CertificationGrid items={items} locale={locale} labels={{ verify: t("verify"), newTab: getT(locale, "common")("newTab"), title: t("title"), close: t("close"), previous: t("previous"), next: t("next") }} />
    </Section>
  );
}
