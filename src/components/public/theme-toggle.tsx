"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { Contrast } from "lucide-react";

export const MODE_STORAGE_KEY = "portfolio-mode";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  return () => obs.disconnect();
}

/** The current mode, and a switch for it. The choice is remembered in the visitor's own localStorage. */
export function useColorMode(defaultMode: "dark" | "light") {
  const mode = useSyncExternalStore(
    subscribe,
    () => (document.documentElement.getAttribute("data-mode") as "dark" | "light") ?? defaultMode,
    () => defaultMode,
  );

  function toggle() {
    const next = mode === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.setAttribute("data-mode", next);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      /* storage unavailable: the choice simply is not remembered */
    }
    window.setTimeout(() => root.classList.remove("theme-switching"), 350);
  }

  return { mode, toggle };
}

/**
 * Visitor light/dark switch. Only rendered when the administrator allows it.
 * The choice lives in the visitor's own localStorage (no cookie, nothing sent to the server).
 */
export function ThemeToggle({
  defaultMode,
  labels,
}: {
  defaultMode: "dark" | "light";
  labels: { light: string; dark: string };
}) {
  const { mode, toggle } = useColorMode(defaultMode);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mode === "dark" ? labels.light : labels.dark}
      className="press grid size-9 place-items-center rounded-full text-muted hover:bg-elevated hover:text-foreground"
    >
      <Contrast className="size-4" aria-hidden />
    </button>
  );
}

const MODE_INIT_SCRIPT = `try{var m=localStorage.getItem("${MODE_STORAGE_KEY}");if(m==="dark"||m==="light"){document.documentElement.setAttribute("data-mode",m)}}catch(e){}`;

/**
 * Applies the visitor's saved choice without a flash. The script runs before the first paint.
 * Switching language builds a new `<html>` in the browser, where scripts do not run, so the effect does it there.
 */
export function SavedMode() {
  useLayoutEffect(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY);
      if (saved === "dark" || saved === "light") document.documentElement.setAttribute("data-mode", saved);
    } catch {
      /* storage unavailable: the default mode stays */
    }
  }, []);
  // React warns about scripts it creates in the browser, unless they are marked as plain text.
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: MODE_INIT_SCRIPT }} />;
}
