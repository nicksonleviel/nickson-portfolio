"use client";

import { buildHref, type RouteBase } from "@/lib/i18n/routes";
import { LOCALES, type Locale } from "@/lib/validation/content";
import { cn } from "@/lib/utils";
import { SiteLink } from "./site-link";

const NAMES: Record<Locale, string> = { en: "English", id: "Bahasa Indonesia" };

/** Switches language while keeping the visitor on the same page. */
export function LanguageSwitch({
  locale,
  base,
  path,
  labels,
}: {
  locale: Locale;
  base: RouteBase;
  /** The current page, without the language. */
  path: string;
  labels: { language: string; switchTo: string };
}) {
  return (
    <div role="group" aria-label={labels.language} className="flex h-8 items-center rounded-full border border-[var(--glass-border)] bg-background/60 p-0.5 font-mono text-[0.8125rem] uppercase tracking-wider">
      {LOCALES.map((l) => {
        const active = l === locale;
        return active ? (
          <span
            key={l}
            aria-current="true"
            lang={l}
            className="grid h-full min-w-8 place-items-center rounded-full bg-elevated px-2 font-medium text-foreground"
          >
            <span aria-hidden>{l}</span>
            <span className="sr-only">{NAMES[l]}</span>
          </span>
        ) : (
          <SiteLink
            key={l}
            href={buildHref(base, l, path)}
            hrefLang={l}
            lang={l}
            prefetch={false}
            // The visible code comes first, so voice control finds the link by what is on screen.
            aria-label={`${l.toUpperCase()}: ${labels.switchTo.replace("{language}", NAMES[l])}`}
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
