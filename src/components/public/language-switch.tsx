"use client";

import { usePathname } from "next/navigation";
import { buildHref, stripLocale, type RouteBase } from "@/lib/i18n/routes";
import { LOCALES, type Locale } from "@/lib/validation/content";
import { cn } from "@/lib/utils";
import { SiteLink } from "./site-link";

const NAMES: Record<Locale, string> = { en: "English", id: "Bahasa Indonesia" };

/** Switches language while keeping the visitor on the same page. */
export function LanguageSwitch({
  locale,
  base,
  labels,
}: {
  locale: Locale;
  base: RouteBase;
  labels: { language: string; switchTo: string };
}) {
  const pathname = usePathname();
  const path = stripLocale(base, pathname);

  return (
    <div role="group" aria-label={labels.language} className="flex h-8 items-center rounded-full border border-[var(--glass-border)] bg-background/60 p-0.5 font-mono text-[0.6875rem] uppercase tracking-wider">
      {LOCALES.map((l) => {
        const active = l === locale;
        return active ? (
          <span
            key={l}
            aria-current="true"
            lang={l}
            className="grid h-full min-w-8 place-items-center rounded-full bg-elevated px-2 font-medium text-foreground"
          >
            {l}
          </span>
        ) : (
          <SiteLink
            key={l}
            href={buildHref(base, l, path)}
            hrefLang={l}
            lang={l}
            prefetch={false}
            aria-label={labels.switchTo.replace("{language}", NAMES[l])}
            className={cn(
              "relative grid h-full min-w-8 place-items-center rounded-full px-2 text-muted transition-colors hover:text-foreground",
              "after:absolute after:-inset-1 after:content-['']",
            )}
          >
            {l}
          </SiteLink>
        );
      })}
    </div>
  );
}
