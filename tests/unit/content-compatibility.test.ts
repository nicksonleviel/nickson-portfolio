import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contentSnapshotSchema } from "@/lib/validation/content";
import { PRESET_TOKENS } from "@/lib/theme/presets";

describe("saved content", () => {
  /*
   * Copies of every content shape that is already stored in Firestore. Stored content
   * is validated on every read, so if this fails, the live site and old versions would
   * fail too. Do not edit the files to make it pass: give the new field a default in
   * src/lib/validation/content.ts, and add a file with the new shape.
   */
  it.each(readdirSync("tests/fixtures").filter((f) => f.startsWith("published-content-")))("%s still loads", (file) => {
    const result = contentSnapshotSchema.safeParse(JSON.parse(readFileSync(`tests/fixtures/${file}`, "utf8")));
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("from before focuses and app details gets the starting focuses and an empty showcase", () => {
    const content = contentSnapshotSchema.parse(JSON.parse(readFileSync("tests/fixtures/published-content-v1.json", "utf8")));
    expect(content.siteConfig.focuses.map((f) => f.id)).toEqual(["ios", "software"]);
    expect(content.projects[0]).toMatchObject({ focuses: [], app: { device: "iphone", icon: null, screenshots: [], demoVideo: null, appStoreUrl: "", testFlightUrl: "" } });
    expect(content.skills[0].skills[0].focuses).toEqual([]);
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
