import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contentSnapshotSchema } from "@/lib/validation/content";
import { PRESET_TOKENS } from "@/lib/theme/presets";

describe("saved content", () => {
  /*
   * A copy of the content shape that is already stored in Firestore. Stored content
   * is validated on every read, so if this fails, the live site and every old
   * version would fail too. Do not edit the file to make it pass: give the new
   * field a default in src/lib/validation/content.ts instead.
   */
  it("from before any schema change still loads", () => {
    const stored = JSON.parse(readFileSync("tests/fixtures/published-content-v1.json", "utf8"));
    const result = contentSnapshotSchema.safeParse(stored);
    expect(result.error?.issues ?? []).toEqual([]);
  });
});

describe("design tokens", () => {
  const css = readFileSync("src/styles/tokens.css", "utf8");
  const cases = Object.entries(PRESET_TOKENS).flatMap(([preset, modes]) => Object.entries(modes).map(([mode, tokens]) => ({ preset, mode, tokens })));

  it.each(cases)("$preset $mode match tokens.css", ({ preset, mode, tokens }) => {
    const block = css.split(`[data-preset="${preset}"][data-mode="${mode}"] {`)[1].split("}")[0];
    for (const [name, value] of Object.entries(tokens)) {
      const variable = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      expect(block, variable).toContain(`--${variable}: ${value};`);
    }
  });
});
