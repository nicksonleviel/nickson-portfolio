import type { Appearance, ModeId, PresetId } from "@/lib/validation/content";

/**
 * Mirror of the preset tokens in src/styles/tokens.css. The CSS file is what
 * the site renders from. This module exists so the admin can compute contrast
 * warnings and preview swatches without reading computed styles.
 * Keep both in sync (checked by tests/unit/content-compatibility.test.ts).
 */
export type TokenSet = {
  background: string;
  surface: string;
  elevated: string;
  foreground: string;
  muted: string;
  cool: string;
  accent: string;
  accentHover: string;
  accentForeground: string;
  accentHoverForeground: string;
  accentText: string;
};

export const PRESET_TOKENS: Record<PresetId, Record<ModeId, TokenSet>> = {
  emerald: {
    dark: {
      background: "#070a09",
      surface: "#161c19",
      elevated: "#232b27",
      foreground: "#f2f4f2",
      muted: "#a3aca6",
      cool: "#86f8c6",
      accent: "#55c99a",
      accentHover: "#86f8c6",
      accentForeground: "#003826",
      accentHoverForeground: "#003826",
      accentText: "#55c99a",
    },
    light: {
      background: "#eef3f0",
      surface: "#ffffff",
      elevated: "#e5ebe7",
      foreground: "#181c1b",
      muted: "#3d4a43",
      cool: "#3e6653",
      accent: "#006c4c",
      accentHover: "#005139",
      accentForeground: "#ffffff",
      accentHoverForeground: "#ffffff",
      accentText: "#006c4c",
    },
  },
  "arctic-crimson": {
    dark: {
      background: "#1c1e1e",
      surface: "#272c2d",
      elevated: "#3a4446",
      foreground: "#f1f5f5",
      muted: "#a8b8ba",
      cool: "#b0e0e6",
      accent: "#dc343b",
      accentHover: "#ff7379",
      accentForeground: "#ffffff",
      accentHoverForeground: "#1c1e1e",
      accentText: "#ff7379",
    },
    light: {
      background: "#f1f5f5",
      surface: "#ffffff",
      elevated: "#e2e9ea",
      foreground: "#1c1e1e",
      muted: "#4d5b5d",
      cool: "#2f7f89",
      accent: "#dc343b",
      accentHover: "#b3262d",
      accentForeground: "#ffffff",
      accentHoverForeground: "#ffffff",
      accentText: "#b3262d",
    },
  },
  monochrome: {
    dark: {
      background: "#1c1e1e",
      surface: "#272c2d",
      elevated: "#3a4446",
      foreground: "#f1f5f5",
      muted: "#a8b8ba",
      cool: "#a8b8ba",
      accent: "#f1f5f5",
      accentHover: "#ffffff",
      accentForeground: "#1c1e1e",
      accentHoverForeground: "#1c1e1e",
      accentText: "#f1f5f5",
    },
    light: {
      background: "#f1f5f5",
      surface: "#ffffff",
      elevated: "#e2e9ea",
      foreground: "#1c1e1e",
      muted: "#4d5b5d",
      cool: "#4d5b5d",
      accent: "#1c1e1e",
      accentHover: "#3a4446",
      accentForeground: "#f1f5f5",
      accentHoverForeground: "#f1f5f5",
      accentText: "#1c1e1e",
    },
  },
};

export const PRESET_LABELS: Record<PresetId, { name: string; description: string }> = {
  emerald: {
    name: "Emerald",
    description: "Near-black foundation with a restrained emerald accent. Default.",
  },
  "arctic-crimson": {
    name: "Arctic Crimson",
    description: "Charcoal foundation, pale arctic secondary, crimson accent.",
  },
  monochrome: {
    name: "Monochrome",
    description: "The same neutral foundation with a pure light-on-dark accent.",
  },
};

export const DEFAULT_APPEARANCE: Appearance = {
  preset: "emerald",
  mode: "dark",
  customAccent: null,
  grid: true,
  texture: false,
  motion: "subtle",
  allowVisitorToggle: false,
  showIndonesian: true,
  heroVisual: "nodes",
};
