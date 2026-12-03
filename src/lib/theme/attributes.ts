import type { CSSProperties } from "react";
import type { Appearance } from "@/lib/validation/content";
import { accentStyle } from "./derive";

/** Data attributes + inline custom-accent vars for <html> (public) or a preview wrapper. */
export function themeAttributes(a: Appearance) {
  return {
    "data-preset": a.preset,
    "data-mode": a.mode,
    "data-grid": a.grid ? "on" : "off",
    "data-texture": a.texture ? "on" : "off",
    "data-motion": a.motion,
    style: accentStyle(a) as CSSProperties | undefined,
  } as const;
}
