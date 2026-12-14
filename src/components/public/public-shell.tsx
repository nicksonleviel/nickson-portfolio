import { Suspense, type ReactNode } from "react";
import type { ContentSnapshot, Locale } from "@/lib/validation/content";
import { getT } from "@/i18n/messages";
import type { RouteBase } from "@/lib/i18n/routes";
import { PageViewBeacon } from "@/features/analytics/page-view-beacon";
import { MotionLevelProvider } from "@/components/shared/reveal";
import { Footer } from "./footer";
import { Navbar } from "./navbar";
import { monogram, visibleNav } from "./nav-items";
import { PointerEffects } from "./pointer-effects";
import { FocusTracker } from "./site-link";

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

  return (
    <MotionLevelProvider level={appearance.motion}>
      <div className="relative isolate flex min-h-dvh flex-col text-foreground">
        <div aria-hidden className="bg-technical bg-technical-grid" />
        <div aria-hidden className="bg-technical bg-technical-grain !h-full" />
        {appearance.motion !== "off" && <PointerEffects />}

        <a
          href="#content"
          className="sr-only z-50 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          {t("skip")}
        </a>

        {/* usePathname() is runtime data on routes that are not prerendered, so it streams in behind a same-height placeholder. */}
        <Suspense fallback={<div aria-hidden className="h-[var(--nav-height)]" />}>
        <Navbar
          locale={locale}
          base={base}
          brandName={name}
          monogram={monogram(name)}
          items={visibleNav(content, locale)}
          showThemeToggle={appearance.allowVisitorToggle && base === "public"}
          defaultMode={appearance.mode}
          labels={{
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
          }}
        />
        </Suspense>

        <Suspense fallback={null}>
          <FocusTracker />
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
      </div>
    </MotionLevelProvider>
  );
}
