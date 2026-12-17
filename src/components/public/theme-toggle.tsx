"use client";

import { useLayoutEffect, useSyncExternalStore, type MouseEvent } from "react";
import { AnimatePresence, motion, useAnimate, useReducedMotionConfig } from "motion/react";
import { Moon, Sun } from "lucide-react";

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

  /** `from` is the control that was used: the new colors spread out from it. */
  function toggle(from?: HTMLElement | null) {
    const next = mode === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const apply = () => {
      root.setAttribute("data-mode", next);
      try {
        localStorage.setItem(MODE_STORAGE_KEY, next);
      } catch {
        /* storage unavailable: the choice simply is not remembered */
      }
    };

    const still = root.getAttribute("data-motion") === "off" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) return apply();

    // A circle of the new colors grows from the switch. Browsers without view transitions cross-fade instead.
    if (from && typeof document.startViewTransition === "function") {
      const box = from.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      root.style.setProperty("--wipe-x", `${x}px`);
      root.style.setProperty("--wipe-y", `${y}px`);
      root.style.setProperty("--wipe-r", `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
      root.classList.add("theme-wipe");
      const transition = document.startViewTransition(apply);
      transition.finished.finally(() => root.classList.remove("theme-wipe"));
      return;
    }
    root.classList.add("theme-switching");
    apply();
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
  const [scope, animate] = useAnimate<HTMLSpanElement>();
  const still = useReducedMotionConfig() ?? false;
  const Icon = mode === "dark" ? Moon : Sun;

  function onClick(e: MouseEvent<HTMLButtonElement>) {
    toggle(e.currentTarget);
    // A small squash, like a soft key being pressed and let go.
    if (!still) animate(scope.current, { scaleX: [1, 1.22, 0.92, 1], scaleY: [1, 0.78, 1.08, 1] }, { duration: 0.5, ease: "easeOut" });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={mode === "dark" ? labels.light : labels.dark}
      className="press grid size-9 place-items-center rounded-full text-muted hover:bg-elevated hover:text-foreground"
    >
      <span ref={scope} className="grid size-5 place-items-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={mode}
            initial={{ rotate: -90, scale: 0.3, opacity: 0, y: 6 }}
            animate={{ rotate: 0, scale: 1, opacity: 1, y: 0 }}
            exit={{ rotate: 90, scale: 0.3, opacity: 0, y: -6 }}
            transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="grid place-items-center"
          >
            <Icon className="size-4" aria-hidden />
          </motion.span>
        </AnimatePresence>
      </span>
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
