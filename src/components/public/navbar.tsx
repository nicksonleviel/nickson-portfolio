"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { buildHref, stripLocale, type NavKey, type RouteBase } from "@/lib/i18n/routes";
import type { Locale } from "@/lib/validation/content";
import { cn } from "@/lib/utils";
import { AccessibilityMenu, type AccessibilityLabels } from "./accessibility-menu";
import { LanguageSwitch } from "./language-switch";
import { ThemeToggle } from "./theme-toggle";
import { SlidingPill } from "./sliding-pill";
import { SiteLink } from "./site-link";

export type NavbarLabels = {
  primary: string;
  menu: string;
  closeMenu: string;
  home: string;
  language: string;
  switchTo: string;
  theme: string;
  themeLight: string;
  themeDark: string;
  accessibility: AccessibilityLabels;
};

type NavbarProps = {
  locale: Locale;
  base: RouteBase;
  brandName: string;
  monogram: string;
  items: { key: NavKey; label: string; path: string }[];
  labels: NavbarLabels;
  showThemeToggle: boolean;
  /** Off when the administrator does not offer the Indonesian version. */
  showLanguageSwitch: boolean;
  defaultMode: "dark" | "light";
};

/** Reads the current page. Render it inside Suspense, with a `NavbarView` without a pathname as the fallback. */
export function Navbar(props: NavbarProps) {
  return <NavbarView {...props} pathname={usePathname()} />;
}

/** Without a pathname nothing is marked as current. Visitors without JavaScript keep that version. */
export function NavbarView({
  pathname = null,
  locale,
  base,
  brandName,
  monogram,
  items,
  labels,
  showThemeToggle,
  showLanguageSwitch,
  defaultMode,
}: NavbarProps & { pathname?: string | null }) {
  const current = pathname === null ? null : stripLocale(base, pathname);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [hovered, setHovered] = useState<NavKey | null>(null);
  const open = openPath !== null && openPath === pathname;
  const panelRef = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenPath(null);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (path: string) => current === path || (path !== "/" && !!current?.startsWith(`${path}/`));

  return (
    <header className="site-header sticky top-0 z-40 px-3 pt-3 sm:px-4">
      <div className="glass relative mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-2 pr-2.5">
        <SiteLink
          href={buildHref(base, locale, "/")}
          className="group flex items-center gap-2.5 rounded-full pr-3"
          aria-label={`${brandName} - ${labels.home}`}
        >
          {/* Drawn by CSS: a mark, not text, so the link is named by the name beside it. */}
          <span
            aria-hidden
            data-monogram={monogram}
            className="before:content-[attr(data-monogram)] grid size-9 place-items-center rounded-full bg-accent font-mono text-[0.875rem] font-semibold tracking-wider text-accent-foreground transition-colors duration-[var(--duration-base)] group-hover:bg-accent-hover group-hover:text-accent-hover-foreground"
          />
          <span className="hidden max-w-40 truncate text-sm font-semibold tracking-tight text-foreground sm:inline">{brandName}</span>
        </SiteLink>

        <nav aria-label={labels.primary} className="hidden md:block">
          <ul data-pill-group className="flex items-center gap-1" onMouseLeave={() => setHovered(null)}>
            {items.map((item) => {
              const active = isActive(item.path);
              return (
                <li key={item.key} onMouseEnter={() => setHovered(item.key)}>
                  <SiteLink
                    href={buildHref(base, locale, item.path)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "press relative inline-flex h-9 items-center rounded-full px-3.5 text-[0.8125rem]",
                      active ? "font-medium text-foreground" : "text-muted hover:text-foreground",
                    )}
                  >
                    {active && <SlidingPill id="nav-active" className="bg-elevated" />}
                    {!active && hovered === item.key && <SlidingPill id="nav-hover" className="bg-[var(--glass-border)]" />}
                    <span className="relative">{item.label}</span>
                  </SiteLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          {showLanguageSwitch && <LanguageSwitch locale={locale} base={base} path={current ?? "/"} labels={{ language: labels.language, switchTo: labels.switchTo }} />}
          {showThemeToggle && (
            <ThemeToggle defaultMode={defaultMode} labels={{ light: labels.themeLight, dark: labels.themeDark }} />
          )}
          <AccessibilityMenu labels={labels.accessibility} />
          <button
            ref={menuButton}
            type="button"
            className="press grid size-10 place-items-center rounded-full text-foreground hover:bg-elevated md:hidden"
            aria-expanded={open}
            aria-controls={open ? "mobile-nav" : undefined}
            aria-label={open ? labels.closeMenu : labels.menu}
            onClick={() => setOpenPath(open ? null : pathname)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="mobile-nav"
            ref={panelRef}
            key="panel"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98, transition: { duration: 0.18, ease: [0.4, 0, 1, 1] } }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="glass-strong mx-auto mt-2 max-w-3xl origin-top rounded-xl md:hidden"
          >
            <nav aria-label={labels.primary} className="p-2">
              <ul className="flex flex-col">
                {items.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <li key={item.key}>
                      <SiteLink
                        href={buildHref(base, locale, item.path)}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpenPath(null)}
                        className={cn(
                          "flex min-h-12 items-center justify-between rounded-lg px-4 py-3 text-base transition-colors",
                          active ? "bg-elevated text-foreground" : "text-muted hover:text-foreground",
                        )}
                      >
                        {item.label}
                        {active && <span aria-hidden className="size-1.5 rounded-full bg-accent" />}
                      </SiteLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}