import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc, paragraphs } from "@/lib/i18n/localize";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { ContactMethods, hasContactMethods } from "../contact-methods";
import { Hero } from "../hero";
import { ProjectCard } from "../project-card";
import { toCardData } from "../project-card-data";
import { Section } from "../section";
import { SkillsGrid } from "../skills-grid";
import { educationItems, experienceItems, Timeline } from "../timeline";
import { publicProjects } from "../public-projects";

export function HomeView({ content, locale, base }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "sections");
  const { profile } = content;

  const featured = publicProjects(content).filter((p) => p.featured);
  const skills = content.skills.filter((c) => c.showOnHome && c.skills.length > 0);
  const experience = experienceItems(content, locale, true);
  const education = educationItems(content, locale, true);
  const aboutText = hasText(profile.bio) ? paragraphs(loc(profile.bio, locale))[0] : "";

  return (
    <>
      <Hero content={content} locale={locale} base={base} />

      {featured.length > 0 && (
        <Section
          headingId="featured-heading"
          eyebrow={t("featured")}
          title={t("featuredTitle")}
          action={{ href: buildHref(base, locale, "/projects"), label: t("allProjects") }}
        >
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {featured.slice(0, 6).map((p, i) => (
              <Reveal as="li" key={p.id} delay={Math.min(i * 0.05, 0.15)}>
                <ProjectCard data={toCardData(p, locale, base)} />
              </Reveal>
            ))}
          </ul>
        </Section>
      )}

      {skills.length > 0 && (
        <Section headingId="skills-heading" eyebrow={t("expertise")} title={t("expertiseTitle")}>
          <SkillsGrid categories={skills} locale={locale} />
        </Section>
      )}

      {experience.length > 0 && (
        <Section headingId="experience-heading" eyebrow={t("experience")} title={t("experienceTitle")}>
          <Timeline items={experience} label={t("experience")} />
        </Section>
      )}

      {education.length > 0 && (
        <Section headingId="education-heading" eyebrow={t("education")} title={t("educationTitle")}>
          <Timeline items={education} label={t("education")} />
        </Section>
      )}

      {aboutText && (
        <Section headingId="about-heading" eyebrow={t("about")} title={t("aboutTitle")}>
          <Reveal>
            <p className="prose-measure text-lg leading-[1.7] text-muted">{aboutText}</p>
            <Button asChild variant="secondary" className="mt-8">
              <Link href={buildHref(base, locale, "/about")}>
                {t("readMore")}
                <ArrowRight />
              </Link>
            </Button>
          </Reveal>
        </Section>
      )}

      {hasContactMethods(profile) && (
        <Section id="contact" headingId="contact-heading" eyebrow={t("contact")} title={t("contactTitle")} className="border-b-0">
          <Reveal>
            <p className="prose-measure mb-8 text-base leading-relaxed text-muted">{t("contactLead")}</p>
            <ContactMethods profile={profile} locale={locale} />
          </Reveal>
        </Section>
      )}
    </>
  );
}
