import type { Appearance } from "@/lib/validation/content";
import { PRESET_TOKENS, type TokenSet } from "./presets";
import { bestOn, contrastRatio, lightnessOf, mix, withLightness } from "./contrast";

export type ContrastWarning = {
  id: string;
  level: "error" | "warning";
  message: string;
  ratio: number;
};

/** The accent as a fill must be this clear on the page background, so buttons and highlights stand out. */
const ACCENT_ON_BACKGROUND = { light: 4.5, dark: 3 } as const;

/**
 * The custom accent adapted to a mode. The picked color is used as it is when it is already
 * clear on that mode's background. Otherwise it keeps its hue and is made darker (light mode)
 * or lighter (dark mode) until it is, with extra color so a pastel turns deep, not gray.
 */
export function accentForMode(accent: string, background: string, mode: "light" | "dark"): string {
  const min = ACCENT_ON_BACKGROUND[mode];
  if (contrastRatio(accent, background) >= min) return accent;
  const step = mode === "light" ? -0.01 : 0.01;
  let best = accent;
  for (let L = lightnessOf(accent) + step; L > 0.05 && L < 0.98; L += step) {
    best = withLightness(accent, L, mode === "light" ? 1.35 : 1);
    if (contrastRatio(best, background) >= min) break;
  }
  return best;
}

/** Resolve the token set for an appearance, applying an optional custom accent. */
export function resolveTokens(appearance: Appearance): TokenSet {
  const base = PRESET_TOKENS[appearance.preset][appearance.mode];
  if (!appearance.customAccent) return base;

  const dark = appearance.mode === "dark";
  const accent = accentForMode(appearance.customAccent.toLowerCase(), base.background, appearance.mode);
  const accentForeground = bestOn(accent, [base.background, "#ffffff"]);

  // Hover moves toward the opposite end of the lightness range for the mode.
  const accentHover = dark ? mix(accent, "#ffffff", 0.35) : mix(accent, "#000000", 0.25);
  const accentHoverForeground = bestOn(accentHover, [base.background, "#ffffff"]);

  // Accent used as small text must clear 4.5:1 on the page background.
  let accentText = accent;
  const target = dark ? "#ffffff" : "#000000";
  for (let i = 1; i <= 10 && contrastRatio(accentText, base.background) < 4.5; i++) {
    accentText = mix(accent, target, i / 10);
  }

  // The second highlight ("cool") is a softer tone of the same hue, so it never clashes with the accent.
  // Starting from the text color and moving away from the background keeps it readable as text.
  const cool = dark ? mix(accentText, "#ffffff", 0.35) : mix(accentText, "#000000", 0.25);

  return { ...base, accent, accentHover, accentForeground, accentHoverForeground, accentText, cool };
}

/** Inline style overrides (only emitted for custom accents). Values are validated hex. */
export function accentStyle(appearance: Appearance): Record<string, string> | undefined {
  if (!appearance.customAccent) return undefined;
  const t = resolveTokens(appearance);
  return {
    "--accent": t.accent,
    "--accent-hover": t.accentHover,
    "--accent-foreground": t.accentForeground,
    "--accent-hover-foreground": t.accentHoverForeground,
    "--accent-text": t.accentText,
    "--cool": t.cool,
  };
}

/**
 * Both modes' accent values for a page whose visitors can switch mode. tokens.css picks the set
 * that matches data-mode, so switching never shows the other mode's accent.
 */
export function accentStyleBothModes(appearance: Appearance): Record<string, string> | undefined {
  if (!appearance.customAccent) return undefined;
  const out: Record<string, string> = {};
  for (const mode of ["dark", "light"] as const) {
    const t = resolveTokens({ ...appearance, mode });
    out[`--custom-${mode}-accent`] = t.accent;
    out[`--custom-${mode}-accent-hover`] = t.accentHover;
    out[`--custom-${mode}-accent-foreground`] = t.accentForeground;
    out[`--custom-${mode}-accent-hover-foreground`] = t.accentHoverForeground;
    out[`--custom-${mode}-accent-text`] = t.accentText;
    out[`--custom-${mode}-cool`] = t.cool;
  }
  return out;
}

export function checkContrast(appearance: Appearance): ContrastWarning[] {
  const t = resolveTokens(appearance);
  const out: ContrastWarning[] = [];
  const add = (id: string, fg: string, bg: string, min: number, label: string, level: "error" | "warning" = "error") => {
    const ratio = contrastRatio(fg, bg);
    if (ratio < min) out.push({ id, level, ratio, message: `${label}: ${ratio.toFixed(2)}:1 (needs ${min}:1)` });
  };

  add("fg-bg", t.foreground, t.background, 4.5, "Body text on background");
  add("muted-bg", t.muted, t.background, 4.5, "Secondary text on background");
  add("muted-surface", t.muted, t.surface, 4.5, "Secondary text on surface");
  add("accent-fg", t.accentForeground, t.accent, 4.5, "Button text on accent");
  add("accent-hover-fg", t.accentHoverForeground, t.accentHover, 4.5, "Button text on accent hover");
  add("accent-text-bg", t.accentText, t.background, 4.5, "Accent links on background");
  add("accent-ui", t.accent, t.background, 3, "Accent borders and icons on background", "warning");
  return out;
}
