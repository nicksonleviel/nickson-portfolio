import type { CSSProperties } from "react";
import type { Appearance } from "@/lib/validation/content";
import { accentStyleBothModes } from "./derive";

/**
 * Data attributes + inline custom-accent vars for <html> (public) or a preview wrapper.
 * A custom accent carries a value for each mode (data-accent="custom", see tokens.css), so the
 * visitor's light/dark switch also switches the accent.
 */
export function themeAttributes(a: Appearance) {
  return {
    "data-preset": a.preset,
    "data-mode": a.mode,
    "data-accent": a.customAccent ? "custom" : undefined,
    "data-grid": a.grid ? "on" : "off",
    "data-texture": a.texture ? "on" : "off",
    "data-motion": a.motion,
    style: accentStyleBothModes(a) as CSSProperties | undefined,
  } as const;
}
