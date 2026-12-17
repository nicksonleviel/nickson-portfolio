import { ArrowRight } from "lucide-react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc, paragraphs } from "@/lib/i18n/localize";
import { resumeFor } from "@/lib/content/resume";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { ContactMethods, hasContactMethods } from "../contact-methods";
import { HeroPanel } from "../hero";
import { PageTransition } from "../page-transition";
import { Eyebrow, Section } from "../section";
import { SkillsGrid } from "../skills-grid";
import { educationItems, experienceItems, Timeline } from "../timeline";
import { SiteLink } from "../site-link";
export function AboutView({ content, locale, base }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "about");
  const s = getT(locale, "sections");
  const nav = getT(locale, "nav");
  const { profile } = content;
  const bio = hasText(profile.bio) ? paragraphs(loc(profile.bio, locale)) : [];
  const experience = experienceItems(content, locale, false);
  const education = educationItems(content, locale, false);
  const skills = content.skills.filter((c) => c.skills.length > 0);
  const showVisual = content.siteConfig.appearance.heroVisual !== "none" || (profile.showPortrait && !!profile.portrait);
  const hasResume = !!resumeFor(content.siteConfig, locale);
  const hasContact = hasContactMethods(profile);
  const secondary = hasResume
    ? { href: "/resume", label: hasContact ? t("resumeContact") : nav("resume") }
    : hasContact
      ? { href: "/contact", label: nav("contact") }
      : null;
  const hasAnything = bio.length > 0 || experience.length > 0 || education.length > 0 || skills.length > 0;

  return (
    <PageTransition>
      <section className="container-page grid gap-10 pb-14 pt-12 sm:pt-16 lg:grid-cols-2 lg:gap-14">
        <div className="flex flex-col justify-center">
          <Reveal immediate>
            <Eyebrow className="mb-5">{t("eyebrowFull")}</Eyebrow>
            <h1 className="font-display text-[clamp(2.25rem,3.6vw+1rem,3.5rem)] font-medium leading-[1.06] tracking-[-0.035em] text-balance">
              {loc(profile.title, locale) || t("title")}
              {hasText(profile.subtitle) && (
                <>
                  <br />
                  {loc(profile.subtitle, locale)}
                </>
              )}
            </h1>
          </Reveal>
          {bio.length > 0 && (
            <Reveal immediate delay={0.05} className="mt-6 space-y-4">
              {bio.map((para, i) => (
                <p key={i} className="prose-measure text-[0.9375rem] leading-[1.75] text-muted sm:text-base">
                  {para}
                </p>
              ))}
            </Reveal>
          )}
          <Reveal immediate delay={0.1}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild className="rounded-full">
                <SiteLink href={buildHref(base, locale, "/projects")}>
                  {t("viewWork")}
                  <ArrowRight />
                </SiteLink>
              </Button>
              {secondary && (
                <Button asChild variant="secondary" className="rounded-full">
                  <SiteLink href={buildHref(base, locale, secondary.href)}>{secondary.label}</SiteLink>
                </Button>
              )}
            </div>
          </Reveal>
        </div>
        {showVisual && (
          <Reveal immediate delay={0.1} className="h-full">
            <HeroPanel content={content} locale={locale} className="min-h-[20rem] lg:min-h-[26rem]" />
          </Reveal>
        )}
      </section>

      {(experience.length > 0 || education.length > 0) && (
        <section aria-label={t("personal")} className="border-t border-border-subtle py-12 sm:py-14">
          <div className="container-page grid gap-12 lg:grid-cols-2 lg:gap-14">
            {experience.length > 0 && (
              <div>
                <Eyebrow>{t("experienceEyebrow")}</Eyebrow>
                <h2 className="heading-lg mb-6 mt-2">{t("experience")}</h2>
                <Timeline items={experience} label={t("experience")} />
              </div>
            )}
            {education.length > 0 && (
              <div>
                <Eyebrow>{t("educationEyebrow")}</Eyebrow>
                <h2 className="heading-lg mb-6 mt-2">{t("education")}</h2>
                <Timeline items={education} label={t("education")} />
              </div>
            )}
          </div>
        </section>
      )}

      {skills.length > 0 && (
        <Section headingId="skills-heading" eyebrow={s("expertise")} title={t("skills")}>
          <SkillsGrid categories={skills} locale={locale} />
        </Section>
      )}

      {hasContact && (
        <Section headingId="about-contact-heading" eyebrow={s("contact")} title={s("contactTitle")}>
          <ContactMethods profile={profile} locale={locale} />
        </Section>
      )}

      {!hasAnything && <div className="container-page py-20 text-center text-sm text-muted">{t("empty")}</div>}
    </PageTransition>
  );
}
