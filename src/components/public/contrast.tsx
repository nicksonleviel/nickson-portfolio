"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

export const CONTRAST_STORAGE_KEY = "portfolio-contrast";

export type Contrast = "standard" | "more";

function subscribe(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-contrast"] });
  return () => observer.disconnect();
}

/** The visitor's contrast choice, and a switch for it. Remembered in their own localStorage only. */
export function useContrast() {
  const contrast = useSyncExternalStore<Contrast>(
    subscribe,
    () => (document.documentElement.getAttribute("data-contrast") === "more" ? "more" : "standard"),
    () => "standard",
  );
  const setContrast = (next: Contrast) => {
    document.documentElement.setAttribute("data-contrast", next);
    try {
      localStorage.setItem(CONTRAST_STORAGE_KEY, next);
    } catch {
      /* storage unavailable: the choice simply is not remembered */
    }
  };
  return { contrast, setContrast };
}

// Without a saved choice, the device's own "increase contrast" setting decides.
const INIT_SCRIPT = `try{var c=null;try{c=localStorage.getItem("${CONTRAST_STORAGE_KEY}")}catch(e){}if(c!=="more"&&c!=="standard")c=matchMedia("(prefers-contrast: more)").matches?"more":"standard";document.documentElement.setAttribute("data-contrast",c)}catch(e){}`;

/** Applies the choice before the first paint. The effect repeats it for a new `<html>`, where scripts do not run. */
export function SavedContrast() {
  useLayoutEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(CONTRAST_STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    const more = saved === "more" || (saved !== "standard" && window.matchMedia("(prefers-contrast: more)").matches);
    document.documentElement.setAttribute("data-contrast", more ? "more" : "standard");
  }, []);
  return <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />;
}
