import { Suspense, type ComponentProps, type ReactNode } from "react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { getT } from "@/i18n/messages";
import type { RouteBase } from "@/lib/i18n/routes";
import { PageViewBeacon } from "@/features/analytics/page-view-beacon";
import { MotionLevelProvider } from "@/components/shared/reveal";
import { BackToTop } from "./back-to-top";
import { Footer } from "./footer";
import { Navbar, NavbarView } from "./navbar";
import { monogram, visibleNav } from "./nav-items";
import { PointerEffects } from "./pointer-effects";
import { RouteFocus } from "./route-focus";
import { ReadAloudBar } from "./read-aloud-bar";
import { FocusTracker } from "./site-link";
import { SiteIntro } from "./site-intro";

/**
 * Page chrome shared by the public site and the admin draft preview.
 * It is purely presentational: it receives content as props and never reads a
 * data source itself, so preview and live render identically.
 */
export function PublicShell({
  content,
  locale,
  base,
  year,
  children,
}: {
  content: ContentSnapshot;
  locale: Locale;
  base: RouteBase;
  year: number;
  children: ReactNode;
}) {
  const t = getT(locale, "nav");
  const { profile, siteConfig } = content;
  const name = profile.fullName.trim() || siteConfig.siteName;
  const appearance = siteConfig.appearance;
  const a11y = getT(locale, "accessibility");
  const navbar: ComponentProps<typeof Navbar> = {
    locale,
    base,
    brandName: name,
    monogram: monogram(name),
    items: visibleNav(content, locale),
    showThemeToggle: appearance.allowVisitorToggle && base === "public",
    showLanguageSwitch: appearance.showIndonesian,
    defaultMode: appearance.mode,
    labels: {
      primary: t("primary"),
      menu: t("menu"),
      closeMenu: t("closeMenu"),
      home: t("home"),
      language: t("language"),
      // Keeps the {language} placeholder: the client fills it per target language.
      switchTo: t("switchTo", { language: "{language}" }),
      theme: t("theme"),
      themeLight: t("themeLight"),
      themeDark: t("themeDark"),
      accessibility: {
        button: a11y("button"),
        title: a11y("title"),
        contrast: a11y("contrast"),
        standard: a11y("standard"),
        increased: a11y("increased"),
        contrastHint: a11y("contrastHint"),
        readAloud: a11y("readAloud"),
        start: a11y("start"),
        stop: a11y("stop"),
        readHint: a11y("readHint"),
        roleButton: a11y("roleButton"),
        roleLink: a11y("roleLink"),
        selected: a11y("selected"),
      },
    },
  };

  return (
    <MotionLevelProvider level={appearance.motion}>
      {base === "public" && appearance.motion !== "off" && <SiteIntro monogram={navbar.monogram} />}
      <div className="intro-stage relative isolate flex min-h-dvh flex-col text-foreground">
        <div aria-hidden className="bg-technical bg-technical-grid" />
        <div aria-hidden className="bg-technical bg-technical-grain !h-full" />
        {appearance.motion !== "off" && <PointerEffects />}
        {appearance.motion !== "off" && <div aria-hidden className="scroll-progress" />}

        <a
          href="#content"
          className="sr-only z-50 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          {t("skip")}
        </a>

        {/* usePathname() is runtime data on routes that are not prerendered, so the marked page streams in. Until then, and without JavaScript, the same links are there. */}
        <Suspense fallback={<NavbarView {...navbar} />}>
          <Navbar {...navbar} />
        </Suspense>

        <Suspense fallback={null}>
          <FocusTracker />
        </Suspense>

        <Suspense fallback={null}>
          <RouteFocus />
        </Suspense>

        {/* Counted only on the live site, never in the admin preview, and only when analytics is switched on. */}
        {base === "public" && siteConfig.analyticsEnabled && (
          <Suspense fallback={null}>
            <PageViewBeacon />
          </Suspense>
        )}
        <main id="content" className="flex-1 outline-none" tabIndex={-1}>
          {children}
        </main>

        <Footer content={content} locale={locale} base={base} year={year} />

        <BackToTop label={t("toTop")} />

        {/* usePathname() again, for stopping the reading on a page change. */}
        <Suspense fallback={null}>
          <ReadAloudBar
            labels={{ player: a11y("player"), pause: a11y("pause"), resume: a11y("resume"), stop: a11y("stop"), previous: a11y("previous"), next: a11y("next"), speed: a11y("speed") }}
          />
        </Suspense>
      </div>
    </MotionLevelProvider>
  );
}
