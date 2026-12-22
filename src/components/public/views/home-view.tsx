import { ArrowRight } from "lucide-react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc, paragraphs } from "@/lib/i18n/localize";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { AvailabilityNote, ContactMethods, hasContactMethods } from "../contact-methods";
import { CertificationsSection } from "../certifications";
import { Hero } from "../hero";
import { PageTransition } from "../page-transition";
import { ProjectCard, type ProjectCardData } from "../project-card";
import { toCardData } from "../project-card-data";
import { Section } from "../section";
import { StackExplorer } from "../stack-explorer";
import { languageItems } from "@/lib/i18n/languages";
import { educationItems, experienceItems, Timeline } from "../timeline";
import { publicProjects } from "../public-projects";
import { SiteLink } from "../site-link";

export function HomeView({
  content,
  locale,
  base,
  focus,
}: {
  content: ContentSnapshot;
  locale: Locale;
  base: RouteBase;
  /** Only needed for the skills list, where the matching skills of every category come first. */
  focus?: string;
}) {
  const t = getT(locale, "sections");
  const { profile } = content;

  const featured = publicProjects(content).filter((p) => p.featured);
  const skills = content.skills.filter((c) => c.showOnHome && c.skills.length > 0);
  const languages = languageItems(profile, locale);
  const experience = experienceItems(content, locale, true);
  const education = educationItems(content, locale, true);
  const aboutText = hasText(profile.bio) ? paragraphs(loc(profile.bio, locale))[0] : "";

  return (
    <PageTransition>
      <Hero content={content} locale={locale} base={base} />

      {featured.length > 0 && (
        <Section
          id="work"
          headingId="featured-heading"
          eyebrow={t("featured")}
          title={t("featuredTitle")}
          action={{ href: buildHref(base, locale, "/projects"), label: t("allProjects") }}
          className="border-t-0 pt-4 sm:pt-6"
        >
          <FeaturedBento projects={featured.slice(0, 3).map((p) => toCardData(p, locale, base, content.siteConfig.categories))} />
        </Section>
      )}

      {(skills.length > 0 || languages.length > 0) && (
        <StackExplorer
          eyebrow={t("skills")}
          title={t("stackTitle")}
          allLabel={getT(locale, "projects")("all")}
          filterLabel={t("stackFilter")}
          groupsLabel={t("stackGroups")}
          shownLabel={t("skillsShown", { count: "{count}" })}
          languages={languages}
          languagesLabel={t("languages")}
          groups={[{
            id: "skills",
            label: t("skills"),
            categories: [...skills]
              .sort((a, b) => a.order - b.order)
              .map((c) => ({
                id: c.id,
                name: loc(c.name, locale),
                skills: c.skills.map((s) => ({ id: s.id, name: s.name, level: hasText(s.level) ? loc(s.level, locale) : "", first: !!focus && s.focuses.includes(focus) })),
              })),
          }]}
        />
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

      <CertificationsSection content={content} locale={locale} homeOnly />

      {aboutText && (
        <Section headingId="about-heading" eyebrow={t("about")} title={t("aboutTitle")}>
          <Reveal>
            <p className="prose-measure text-lg leading-[1.7] text-muted">{aboutText}</p>
            <Button asChild variant="secondary" className="mt-8">
              <SiteLink href={buildHref(base, locale, "/about")}>
                {t("readMore")}
                <ArrowRight />
              </SiteLink>
            </Button>
          </Reveal>
        </Section>
      )}

      {hasContactMethods(profile) && (
        <Section
          id="contact"
          headingId="contact-heading"
          eyebrow={t("contact")}
          title={loc(profile.contactCta.heading, locale).trim() || t("contactTitle")}
          className="border-b-0"
        >
          <Reveal>
            {hasText(profile.contactCta.body) && (
              <p className="prose-measure mb-6 text-base leading-relaxed text-muted">{loc(profile.contactCta.body, locale)}</p>
            )}
            <AvailabilityNote profile={profile} locale={locale} />
            <ContactMethods profile={profile} locale={locale} />
          </Reveal>
        </Section>
      )}
    </PageTransition>
  );
}

/** One large tile with two stacked tiles beside it. Degrades to one or two columns for fewer projects. */
function FeaturedBento({ projects }: { projects: ProjectCardData[] }) {
  const [first, ...rest] = projects;
  if (!first) return null;
  if (rest.length === 0) {
    return (
      <Reveal>
        <ProjectCard data={first} priority className="h-80 sm:h-[26rem]" />
      </Reveal>
    );
  }
  if (rest.length === 1) {
    return (
      <ul className="grid gap-5 sm:grid-cols-2">
        {projects.map((p, i) => (
          <Reveal as="li" key={p.id} delay={i * 0.05}>
            <ProjectCard data={p} priority={i === 0} className="h-80" />
          </Reveal>
        ))}
      </ul>
    );
  }
  return (
    <ul className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
      <Reveal as="li" className="lg:row-span-2">
        <ProjectCard data={first} priority className="h-80 lg:h-full lg:min-h-[32rem]" />
      </Reveal>
      {rest.map((p, i) => (
        <Reveal as="li" key={p.id} delay={0.05 * (i + 1)}>
          <ProjectCard data={p} className="h-64" />
        </Reveal>
      ))}
    </ul>
  );
}
