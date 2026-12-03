"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

export const MODE_STORAGE_KEY = "portfolio-mode";

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  return () => obs.disconnect();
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
  const mode = useSyncExternalStore(
    subscribe,
    () => (document.documentElement.getAttribute("data-mode") as "dark" | "light") ?? defaultMode,
    () => defaultMode,
  );
  const next = mode === "dark" ? "light" : "dark";

  function toggle() {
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

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mode === "dark" ? labels.light : labels.dark}
      className="grid size-11 place-items-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-foreground"
    >
      {mode === "dark" ? <Sun className="size-[1.125rem]" /> : <Moon className="size-[1.125rem]" />}
    </button>
  );
}

/** Runs before paint to apply the visitor's saved choice without a flash. */
export const MODE_INIT_SCRIPT = `try{var m=localStorage.getItem("${MODE_STORAGE_KEY}");if(m==="dark"||m==="light"){document.documentElement.setAttribute("data-mode",m)}}catch(e){}`;
