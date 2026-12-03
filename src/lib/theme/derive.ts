import type { Appearance } from "@/lib/validation/content";
import { PRESET_TOKENS, type TokenSet } from "./presets";
import { bestOn, contrastRatio, mix } from "./contrast";

export type ContrastWarning = {
  id: string;
  level: "error" | "warning";
  message: string;
  ratio: number;
};

/** Resolve the token set for an appearance, applying an optional custom accent. */
export function resolveTokens(appearance: Appearance): TokenSet {
  const base = PRESET_TOKENS[appearance.preset][appearance.mode];
  if (!appearance.customAccent) return base;

  const accent = appearance.customAccent.toLowerCase();
  const dark = appearance.mode === "dark";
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

  return { ...base, accent, accentHover, accentForeground, accentHoverForeground, accentText };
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
  };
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
