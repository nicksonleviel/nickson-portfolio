import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { accentStyle, accentStyleBothModes, resolveTokens } from "../../src/lib/theme/derive";
import { DEFAULT_APPEARANCE, PRESET_TOKENS } from "../../src/lib/theme/presets";

/* Increased contrast promises 7:1 for text (WCAG AAA) and 3:1 for borders. This holds tokens.css to it. */

const css = readFileSync("src/styles/tokens.css", "utf8").replace(/\r\n/g, "\n");

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const luminanceOf = ([r, g, b]: number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const luminance = (hex: string) => luminanceOf(rgb(hex).map(linear));
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const contrast = (a: string, b: string) => ratio(luminance(a), luminance(b));

const tokens = (preset: string, mode: string) => {
  const block = css.split(`[data-contrast="more"] [data-preset="${preset}"][data-mode="${mode}"] {`)[1].split("}")[0];
  return Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
};

const cases = ["emerald", "arctic-crimson", "monochrome"].flatMap((preset) => ["dark", "light"].map((mode) => ({ preset, mode })));

describe.each(cases)("increased contrast: $preset $mode", ({ preset, mode }) => {
  const t = tokens(preset, mode);
  const surfaces = [t.background, t.surface, t.elevated];

  it.each(["foreground", "muted", "accent-text", "cool"])("%s reads at 7:1 on every surface", (name) => {
    for (const surface of surfaces) expect(contrast(t[name], surface)).toBeGreaterThanOrEqual(7);
  });

  it("text on the accent reads at 7:1, also on hover", () => {
    expect(contrast(t["accent-foreground"], t.accent)).toBeGreaterThanOrEqual(7);
    expect(contrast(t["accent-hover-foreground"], t["accent-hover"])).toBeGreaterThanOrEqual(7);
  });

  it("borders stand out at 3:1", () => {
    for (const surface of surfaces) expect(contrast(t.border, surface)).toBeGreaterThanOrEqual(3);
  });
});

/* A custom accent is mixed with white or black by the browser, in Oklab. */
function mixOklab(a: string, b: string, shareOfA: number) {
  const toLab = (hex: string) => {
    const [r, g, bl] = rgb(hex).map(linear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * bl);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * bl);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * bl);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const [x, y] = [toLab(a), toLab(b)];
  const [L, A, B] = x.map((v, i) => v * shareOfA + y[i] * (1 - shareOfA));
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
  return luminanceOf([4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map(clamp));
}

describe.each([
  { mode: "dark", other: "#ffffff", surface: "#1f2526" },
  { mode: "light", other: "#000000", surface: "#eef2ef" },
])("increased contrast with a custom accent, $mode", ({ mode, other, surface }) => {
  const share = Number(new RegExp(`--accent-text: color-mix\\(in oklab, var\\(--custom-${mode}-accent\\) (\\d+)%`).exec(css)![1]) / 100;

  // The extremes of the color cube, which mix least favorably.
  it.each(["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00", "#00ffff", "#ff00ff"])("%s still reads at 7:1", (accent) => {
    expect(ratio(mixOklab(accent, other, share), luminance(surface))).toBeGreaterThanOrEqual(7);
  });
});

describe.each(["dark", "light"] as const)("the second highlight follows a custom accent, %s", (mode) => {
  it.each(["#a8c6fe", "#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#ffff00"])("%s gives a readable tone of its own", (customAccent) => {
    for (const preset of ["emerald", "arctic-crimson", "monochrome"] as const) {
      const appearance = { ...DEFAULT_APPEARANCE, preset, mode, customAccent };
      const t = resolveTokens(appearance);
      expect(t.cool).not.toBe(PRESET_TOKENS[preset][mode].cool);
      expect(contrast(t.cool, t.background)).toBeGreaterThanOrEqual(4.5);
      expect(accentStyle(appearance)!["--cool"]).toBe(t.cool);
      expect(accentStyleBothModes(appearance)![`--custom-${mode}-cool`]).toBe(t.cool);
    }
  });
});
