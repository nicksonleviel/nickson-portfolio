import Link from "next/link";
import { ArrowRight, ArrowUpRight, Download } from "lucide-react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { hasText, loc } from "@/lib/i18n/localize";
import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { getT } from "@/i18n/messages";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/shared/reveal";
import { MediaImage } from "@/components/shared/media-image";
import { HeroVisual } from "./hero-visual";

export function Hero({ content, locale, base }: { content: ContentSnapshot; locale: Locale; base: RouteBase }) {
  const t = getT(locale, "hero");
  const { profile, siteConfig } = content;
  const { appearance, resume } = siteConfig;
  const showVisual = appearance.heroVisual !== "none";
  const portrait = profile.showPortrait ? profile.portrait : null;

  const badge = profile.statusBadge.enabled ? loc(profile.statusBadge.text, locale).trim() : "";

  return (
    <section className="relative border-b border-border-subtle">
      <div className="container-page grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-12 lg:gap-8 lg:py-28">
        <div className={showVisual ? "lg:col-span-7" : "lg:col-span-9"}>
          {badge && (
            <Reveal>
              <p className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-border-strong px-3.5 py-1.5 text-[0.8125rem] text-muted">
                <span aria-hidden className="relative flex size-2">
                  <span className="motion-decor absolute inline-flex size-full animate-ping rounded-full bg-cool opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-cool" />
                </span>
                {badge}
              </p>
            </Reveal>
          )}

          <Reveal delay={0.05}>
            <h1 className="display">{profile.fullName}</h1>
          </Reveal>

          <Reveal delay={0.1}>
            <p className="mt-5 flex items-center gap-3 text-xl font-medium tracking-tight text-foreground sm:text-2xl">
              <span aria-hidden className="h-px w-8 bg-accent" />
              {loc(profile.title, locale)}
            </p>
            {hasText(profile.subtitle) && (
              <p className="mt-3 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{loc(profile.subtitle, locale)}</p>
            )}
          </Reveal>

          {hasText(profile.intro) && (
            <Reveal delay={0.15}>
              <p className="prose-measure mt-6 text-base leading-[1.75] text-muted">{loc(profile.intro, locale)}</p>
            </Reveal>
          )}

          <Reveal delay={0.2}>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href={buildHref(base, locale, "/projects")}>
                  {t("viewProjects")}
                  <ArrowRight />
                </Link>
              </Button>
              {resume && (
                <Button asChild size="lg" variant="secondary">
                  <a href={resume.url} download={resume.fileName}>
                    <Download />
                    {t("downloadResume")}
                  </a>
                </Button>
              )}
            </div>
            {profile.social.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 font-mono text-[0.8125rem]">
                {profile.social.map((s) => (
                  <li key={s.id}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-underline inline-flex items-center gap-1 py-1 text-muted transition-colors hover:text-foreground"
                    >
                      {s.label}
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </div>

        {showVisual && (
          <div className="lg:col-span-5">
            <Reveal delay={0.1}>
              <HeroVisual label={t("visualLabel")}>
                {portrait ? <MediaImage media={portrait} locale={locale} priority sizes="160px" /> : null}
              </HeroVisual>
            </Reveal>
          </div>
        )}
      </div>
    </section>
  );
}
