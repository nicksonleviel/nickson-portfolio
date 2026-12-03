"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { buildHref, stripLocale, type NavKey, type RouteBase } from "@/lib/i18n/routes";
import type { Locale } from "@/lib/validation/content";
import { cn } from "@/lib/utils";
import { LanguageSwitch } from "./language-switch";
import { ThemeToggle } from "./theme-toggle";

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
};

export function Navbar({
  locale,
  base,
  brandName,
  monogram,
  items,
  labels,
  showThemeToggle,
  defaultMode,
}: {
  locale: Locale;
  base: RouteBase;
  brandName: string;
  monogram: string;
  items: { key: NavKey; label: string; path: string }[];
  labels: NavbarLabels;
  showThemeToggle: boolean;
  defaultMode: "dark" | "light";
}) {
  const pathname = usePathname();
  const current = stripLocale(base, pathname);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenPath(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (path: string) => (path === "/" ? current === "/" : current === path || current.startsWith(`${path}/`));

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-glass backdrop-blur-md">
      <div className="container-page flex h-[var(--nav-height)] items-center justify-between gap-4">
        <Link
          href={buildHref(base, locale, "/")}
          className="group flex items-center gap-3 rounded-sm"
          aria-label={`${brandName} - ${labels.home}`}
        >
          <span
            aria-hidden
            className="grid size-9 place-items-center rounded-sm border border-border-strong font-mono text-[0.8125rem] font-medium tracking-wider text-foreground transition-colors duration-[var(--duration-base)] group-hover:border-accent group-hover:text-accent-text"
          >
            {monogram}
          </span>
          <span className="hidden text-sm font-medium tracking-tight text-foreground sm:inline">{brandName}</span>
        </Link>

        <nav aria-label={labels.primary} className="hidden md:block">
          <ul className="flex items-center gap-1">
            {items.map((item) => {
              const active = isActive(item.path);
              return (
                <li key={item.key}>
                  <Link
                    href={buildHref(base, locale, item.path)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative inline-flex h-10 items-center px-3.5 text-sm transition-colors duration-[var(--duration-fast)]",
                      active ? "text-foreground" : "text-muted hover:text-foreground",
                    )}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId={`nav-active-${base}`}
                        className="absolute inset-x-3 -bottom-px h-px bg-accent"
                        transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitch locale={locale} base={base} labels={{ language: labels.language, switchTo: labels.switchTo }} />
          {showThemeToggle && (
            <ThemeToggle defaultMode={defaultMode} labels={{ light: labels.themeLight, dark: labels.themeDark }} />
          )}
          <button
            type="button"
            className="grid size-11 place-items-center rounded-md text-foreground transition-colors hover:bg-elevated md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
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
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            className="overflow-hidden border-t border-border-subtle bg-background md:hidden"
          >
            <nav aria-label={labels.primary} className="container-page py-3">
              <ul className="flex flex-col">
                {items.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <li key={item.key} className="border-b border-border-subtle last:border-b-0">
                      <Link
                        href={buildHref(base, locale, item.path)}
                        aria-current={active ? "page" : undefined}
                        onClick={() => setOpenPath(null)}
                        className={cn(
                          "flex min-h-12 items-center justify-between py-3 text-base",
                          active ? "text-foreground" : "text-muted",
                        )}
                      >
                        {item.label}
                        {active && <span aria-hidden className="size-1.5 rounded-full bg-accent" />}
                      </Link>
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
