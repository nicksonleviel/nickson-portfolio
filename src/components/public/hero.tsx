import Link from "next/link";
import { ArrowDown, ArrowUpRight, Download, Smartphone } from "lucide-react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { socialName } from "@/lib/i18n/labels";
import { resumeFor } from "@/lib/content/resume";
import { downloadUrl } from "@/lib/cloudinary/urls";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { MediaImage } from "@/components/shared/media-image";
import { HeroVisual } from "./hero-visual";

/** Status badge dot color. Semantic tokens only. */
const BADGE_DOT = { accent: "bg-accent", cool: "bg-cool", muted: "bg-muted" } as const;

/** Up to three skill names from the CMS, in category order. Empty when none are published. */
function leadingSkills(content: ContentSnapshot): string[] {
  return [...content.skills]
    .sort((a, b) => a.order - b.order)
    .flatMap((c) => c.skills.map((s) => s.name))
    .slice(0, 3);
}

/**
 * Framed visual with small floating metadata panels. Shared by the home hero
 * and the About page. Everything shown comes from the profile or the skills list.
 */
export function HeroPanel({ content, locale, className }: { content: ContentSnapshot; locale: Locale; className?: string }) {
  const t = getT(locale, "hero");
  const { profile } = content;
  const portrait = profile.showPortrait ? profile.portrait : null;
  const skills = leadingSkills(content);
  const domain = hasText(profile.subtitle) ? loc(profile.subtitle, locale) : "";
  const primary = loc(profile.title, locale);

  return (
    <div
      className={
        "relative h-full min-h-[20rem] overflow-hidden rounded-xl border border-border bg-surface " + (className ?? "")
      }
    >
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,var(--accent-soft),transparent_75%)]" />
      <HeroVisual label={t("visualLabel")}>
        {portrait ? <MediaImage media={portrait} locale={locale} priority sizes="200px" /> : null}
      </HeroVisual>

      {skills.length > 0 && (
        <p className="glass-strong absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-lg border border-[var(--glass-border)] px-3 py-1.5 font-mono text-[0.6875rem] text-foreground">
          <Smartphone className="size-3.5 shrink-0 text-accent-text" aria-hidden />
          <span className="truncate">{skills.join(" \u2022 ")}</span>
        </p>
      )}

      {(primary || domain) && (
        <dl className="glass-strong absolute bottom-3 right-3 flex divide-x divide-border rounded-lg border border-[var(--glass-border)] font-mono">
          <div className="max-w-44 px-4 py-2.5">
            <dt className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">{t("primary")}</dt>
            <dd className="mt-1 truncate font-sans text-[0.8125rem] font-medium text-foreground">{primary}</dd>
          </div>
          {domain && (
            <div className="max-w-52 px-4 py-2.5">
              <dt className="text-[0.625rem] uppercase tracking-[0.14em] text-muted">{t("domain")}</dt>
              <dd className="mt-1 truncate font-sans text-[0.8125rem] font-medium text-accent-text">{domain}</dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}

export function Hero({ content, locale, base }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "hero");
  const { profile, siteConfig } = content;
  const { appearance } = siteConfig;
  const resume = resumeFor(siteConfig, locale);
  const showVisual = appearance.heroVisual !== "none";
  const badge = profile.statusBadge.enabled ? loc(profile.statusBadge.text, locale).trim() : "";
  const name = profile.fullName.trim();
  const title = loc(profile.title, locale).trim();

  return (
    <section className="relative">
      <div className="container-page grid gap-10 pb-14 pt-10 sm:pt-14 lg:grid-cols-2 lg:gap-8 lg:pb-16 lg:pt-16">
        <div className="flex flex-col justify-center">
          {(badge || (name && title)) && (
            <Reveal>
              <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
                {badge && (
                  <p className="inline-flex items-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] px-3 py-1 font-mono text-[0.6875rem] text-foreground">
                    <span aria-hidden className="relative flex size-1.5">
                      <span className={`motion-decor absolute inline-flex size-full animate-ping rounded-full opacity-60 ${BADGE_DOT[profile.statusBadge.color]}`} />
                      <span className={`relative inline-flex size-1.5 rounded-full ${BADGE_DOT[profile.statusBadge.color]}`} />
                    </span>
                    {badge}
                  </p>
                )}
                {name && title && <p className="font-mono text-[0.75rem] text-muted">{title}</p>}
              </div>
            </Reveal>
          )}
          <Reveal delay={0.05}>
            <h1 className="font-display text-[clamp(2.25rem,3.6vw+1rem,3.75rem)] font-medium leading-[1.06] tracking-[-0.035em] text-balance">
              {name || title}
            </h1>
          </Reveal>
          {(hasText(profile.subtitle) || hasText(profile.intro)) && (
            <Reveal delay={0.1}>
              <div className="prose-measure mt-6 space-y-3 text-[0.9375rem] leading-relaxed text-muted sm:text-base">
                {hasText(profile.subtitle) && <p>{loc(profile.subtitle, locale)}</p>}
                {hasText(profile.intro) && <p>{loc(profile.intro, locale)}</p>}
              </div>
            </Reveal>
          )}
          <Reveal delay={0.15}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="md" className="rounded-full">
                <Link href={buildHref(base, locale, "/projects")}>
                  {t("viewProjects")}
                  <ArrowDown />
                </Link>
              </Button>
              {resume && (
                <Button asChild size="md" variant="secondary" className="rounded-full">
                  <a href={downloadUrl(resume.url)} download={resume.fileName}>
                    <Download />
                    {t("downloadResume")}
                  </a>
                </Button>
              )}
            </div>
            {profile.social.length > 0 && (
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3 font-mono text-[0.75rem]">
                {profile.social.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-underline inline-flex items-center gap-1 py-1 text-muted transition-colors hover:text-foreground"
                    >
                      {socialName(s)}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>
        {showVisual && (
          <Reveal delay={0.1} className="h-full">
            <HeroPanel content={content} locale={locale} className="min-h-[20rem] lg:min-h-[24rem]" />
          </Reveal>
        )}
      </div>
    </section>
  );
}
