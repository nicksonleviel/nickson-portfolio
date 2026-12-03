import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc, paragraphs } from "@/lib/i18n/localize";
import type { RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { Reveal } from "@/components/shared/reveal";
import { MediaImage } from "@/components/shared/media-image";
import { ContactMethods, hasContactMethods } from "../contact-methods";
import { PageHeader, Section } from "../section";
import { SkillsGrid } from "../skills-grid";
import { educationItems, experienceItems, Timeline } from "../timeline";

export function AboutView({ content, locale }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "about");
  const s = getT(locale, "sections");
  const { profile } = content;

  const bio = hasText(profile.bio) ? paragraphs(loc(profile.bio, locale)) : [];
  const experience = experienceItems(content, locale, false);
  const education = educationItems(content, locale, false);
  const skills = content.skills.filter((c) => c.skills.length > 0);
  const portrait = profile.showPortrait ? profile.portrait : null;
  const hasAnything = bio.length > 0 || experience.length > 0 || education.length > 0 || skills.length > 0;

  return (
    <>
      <PageHeader eyebrow={t("eyebrow")} title={profile.fullName.trim() || t("title")} lead={loc(profile.title, locale)} />

      {bio.length > 0 && (
        <section aria-labelledby="bio-heading" className="border-b border-border-subtle py-14 sm:py-20">
          <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-16">
            <h2 id="bio-heading" className="eyebrow lg:col-span-3 lg:pt-2">
              {t("personal")}
            </h2>
            <div className={portrait ? "lg:col-span-6" : "lg:col-span-9"}>
              <Reveal className="space-y-6">
                {bio.map((para, i) => (
                  <p key={i} className={i === 0 ? "prose-measure text-xl leading-[1.6] text-foreground" : "prose-measure text-base leading-[1.8] text-muted"}>
                    {para}
                  </p>
                ))}
              </Reveal>
            </div>
            {portrait && (
              <div className="lg:col-span-3">
                <div className="aspect-[4/5] overflow-hidden rounded-lg border border-border bg-surface">
                  <MediaImage media={portrait} locale={locale} sizes="(min-width: 1024px) 280px, 60vw" />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {experience.length > 0 && (
        <Section headingId="exp-heading" eyebrow={s("experience")} title={t("experience")}>
          <Timeline items={experience} label={t("experience")} />
        </Section>
      )}

      {education.length > 0 && (
        <Section headingId="edu-heading" eyebrow={s("education")} title={t("education")}>
          <Timeline items={education} label={t("education")} />
        </Section>
      )}

      {skills.length > 0 && (
        <Section headingId="skills-heading" eyebrow={s("expertise")} title={t("skills")}>
          <SkillsGrid categories={skills} locale={locale} />
        </Section>
      )}

      {hasContactMethods(profile) && (
        <Section headingId="about-contact-heading" eyebrow={s("contact")} title={s("contactTitle")} className="border-b-0">
          <ContactMethods profile={profile} locale={locale} />
        </Section>
      )}

      {!hasAnything && (
        <div className="container-page py-20 text-center text-sm text-muted">{t("empty")}</div>
      )}
    </>
  );
}
