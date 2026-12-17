"use client";

import { ViewTransition, type ReactNode } from "react";
import { useMotionLevel } from "@/components/shared/reveal";

/**
 * Animates a page change: the old page fades out quickly, the new one fades in
 * with a short rise. The motion itself lives in globals.css (`.page`).
 *
 * Put it at the top of each page's view. A layout cannot do this, because it
 * stays mounted while the page inside it changes. The header stays still and the
 * footer follows the page (see globals.css). Browser Back and Forward, and
 * browsers without view transitions, show the page without animation.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const off = useMotionLevel() === "off";
  return (
    <ViewTransition enter={off ? "none" : "page"} exit={off ? "none" : "page"} default="none">
      {/* One element for the browser to animate, whatever the view renders. */}
      <div>{children}</div>
    </ViewTransition>
  );
}
