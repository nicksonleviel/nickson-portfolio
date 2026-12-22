import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Automated accessibility checks (axe, WCAG 2.2 A and AA) for every public page, in both modes and
 * both contrast levels. A tool finds only part of the problems: keyboard and screen reader use
 * still has to be tried by hand now and then (docs/test-cases.md).
 */

const PAGES = [
  "/",
  "/projects",
  "/projects/sample-ios-app",
  "/projects/sample-web-service",
  "/about",
  "/cv",
  "/contact",
  "/id",
  "/id/projects/sample-ios-app",
  "/id/about",
  "/projects/does-not-exist",
];

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

async function prepare(page: Page, mode: "dark" | "light", contrast: "standard" | "more") {
  await page.addInitScript(
    ([m, c]) => {
      localStorage.setItem("portfolio-mode", m);
      localStorage.setItem("portfolio-contrast", c);
    },
    [mode, contrast],
  );
  // No opening animation or transitions to catch half way.
  await page.emulateMedia({ reducedMotion: "reduce" });
}

/** Content further down fades in as it is reached. It is all shown here, so it is all checked. */
const reveal = (page: Page) => page.addStyleTag({ content: "[data-reveal],img[data-fade]{opacity:1!important;transform:none!important}" });

async function violations(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  // Short enough to read in a test log: the rule, and where.
  return result.violations.map((v) => `${v.id} (${v.impact}): ${v.help} -> ${v.nodes.slice(0, 4).map((n) => n.target.join(" ")).join(" | ")}`);
}

for (const mode of ["dark", "light"] as const) {
  for (const contrast of ["standard", "more"] as const) {
    test(`public pages have no detectable violations (${mode}, ${contrast} contrast)`, async ({ page }) => {
      test.setTimeout(240_000);
      await prepare(page, mode, contrast);
      for (const path of PAGES) {
        await page.goto(path);
        await reveal(page);
        await expect(page.locator("html")).toHaveAttribute("data-contrast", contrast);
        await expect(page.locator("html")).toHaveAttribute("data-mode", mode);
        expect.soft(await violations(page), path).toEqual([]);
      }
    });
  }
}

test("public pages have no detectable violations on a small phone", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 375, height: 812 });
  await prepare(page, "dark", "standard");
  for (const path of PAGES) {
    await page.goto(path);
    await reveal(page);
    expect.soft(await violations(page), path).toEqual([]);
  }
});

test("menus, dialogs and the reading player have no detectable violations", async ({ page }) => {
  await prepare(page, "dark", "standard");
  await page.addInitScript(() => {
    // The test browser has no voices: speaking is accepted and simply never finishes.
    Object.defineProperty(window, "speechSynthesis", { value: { speak() {}, cancel() {}, getVoices: () => [] } });
    Object.assign(window, { SpeechSynthesisUtterance: class {} });
  });
  await page.goto("/projects/sample-ios-app");
  await reveal(page);

  const menu = page.getByRole("banner").getByRole("button", { name: "Accessibility Options" });
  await expect(async () => {
    await menu.click();
    await expect(page.getByRole("button", { name: "Increased" })).toBeVisible({ timeout: 500 });
  }).toPass();
  expect.soft(await violations(page), "accessibility menu").toEqual([]);

  await page.getByRole("button", { name: "Read This Page" }).click();
  // The menu fades out. Text caught half way through would read as too faint.
  await expect(page.getByRole("button", { name: "Increased" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Read Aloud Player" })).toBeVisible();
  expect.soft(await violations(page), "read aloud player").toEqual([]);
  await page.getByRole("button", { name: "Stop Reading" }).click();

  await page.getByRole("button", { name: "Enlarge Item 1 of 5" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect.soft(await violations(page), "enlarged screenshot").toEqual([]);
});
