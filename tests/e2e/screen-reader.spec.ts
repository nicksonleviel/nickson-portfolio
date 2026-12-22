import { expect, test } from "@playwright/test";

/**
 * What a screen reader and a keyboard are given. These read the browser's accessibility tree,
 * which is what VoiceOver, NVDA and TalkBack are fed. They do not replace listening with one
 * (docs/test-cases-before-commit.md).
 */

const PAGES = ["/", "/projects", "/projects/sample-ios-app", "/about", "/contact", "/cv", "/id", "/id/projects/sample-ios-app"];

const SIZES = [
  { name: "a laptop", viewport: { width: 1280, height: 800 } },
  { name: "a phone", viewport: { width: 375, height: 740 } },
];

/** Clicks until the page's scripts are there to answer. */
async function until(action: () => Promise<void>, check: () => Promise<void>) {
  await expect(async () => {
    await action();
    await check();
  }).toPass();
}

for (const size of SIZES) {
  test.describe(`on ${size.name}`, () => {
    test.use({ viewport: size.viewport });

    test("every page has its landmarks, one heading, and names without symbols", async ({ page }) => {
      test.setTimeout(240_000);
      for (const path of PAGES) {
        await page.goto(path);
        await expect(page.getByRole("banner"), path).toHaveCount(1);
        await expect(page.getByRole("main"), path).toHaveCount(1);
        await expect(page.getByRole("contentinfo"), path).toHaveCount(1);
        await expect(page.getByRole("heading", { level: 1 }), path).toHaveCount(1);
        const tree = await page.getByRole("main").ariaSnapshot();
        // Separators and numbering are for the eye: "slash slash" and "bullet" are never read.
        expect(tree, path).not.toMatch(/\/\/ |\u2022/);
      }
    });

    test("Tab reaches only things that are on screen and visibly focused", async ({ page }) => {
      test.setTimeout(240_000);
      // Smooth scrolling and entrances would be caught half way.
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const path of ["/", "/projects/sample-ios-app", "/about"]) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const problems: string[] = [];
        for (let i = 0; i < 90; i++) {
          await page.keyboard.press("Tab");
          const found = await page.evaluate(async () => {
            await new Promise((done) => setTimeout(done, 60));
            const el = document.activeElement as HTMLElement | null;
            // The end of the page (or the development tools' own button).
            if (!el || el === document.body || el.tagName === "NEXTJS-PORTAL") return null;
            const style = getComputedStyle(el);
            const box = el.getBoundingClientRect();
            const label = `${el.tagName} ${el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 40)}`;
            const ringed = (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none" || !!el.closest("[data-tilt]");
            const seen = box.width > 1 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
            return { label, ringed, seen };
          });
          if (!found) break;
          if (!found.ringed) problems.push(`no focus ring: ${found.label}`);
          if (!found.seen) problems.push(`off screen: ${found.label}`);
        }
        expect(problems, path).toEqual([]);
      }
    });
  });
}

test("things are called by their names, and links that leave the tab say so", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 3, name: "Sample iOS App", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sample iOS App", exact: true })).toBeVisible();
  await expect(page.getByRole("group", { name: "Language" })).toContainText("English");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "GitHub (opens in a new tab)" })).toBeVisible();

  await page.goto("/projects/sample-ios-app");
  await expect(page.getByRole("navigation", { name: "Project Sections" }).getByRole("link", { name: "Project Overview", exact: true })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "View on the App Store (opens in a new tab)" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "More Work" })).toBeVisible();
});

test("the skills tabs take arrow keys, and filtering is announced", async ({ page }) => {
  await page.goto("/");
  const skills = page.getByRole("tab", { name: "Skills" });
  const languages = page.getByRole("tab", { name: "Languages" });
  await skills.scrollIntoViewIfNeeded();
  await until(
    async () => {
      await skills.focus();
      await page.keyboard.press("ArrowRight");
    },
    () => expect(languages).toHaveAttribute("aria-selected", "true", { timeout: 500 }),
  );
  await expect(languages).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: "Languages" })).toBeVisible();
  await page.keyboard.press("Home");
  await expect(skills).toBeFocused();
  await expect(skills).toHaveAttribute("aria-selected", "true");

  await page.goto("/projects");
  const filter = page.getByRole("group", { name: "Filter Projects by Category" }).getByRole("button", { name: "Software Engineering" });
  await until(
    () => filter.click(),
    () => expect(filter).toHaveAttribute("aria-pressed", "true", { timeout: 500 }),
  );
  await expect(page.getByRole("status").filter({ hasText: "Projects shown: 1" })).toHaveCount(1);
});

test("focus moves to the new page after following a link", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("navigation", { name: "Primary Navigation" }).getByRole("link", { name: "About" }).press("Enter");
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("main")).toBeFocused();
});

test("a keyboard opens any screenshot at once, and returns to it", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto("/projects/sample-ios-app");
  await page.waitForLoadState("networkidle");
  // A screen reader activates a button without a mouse, even one that is off to the side.
  const second = page.getByRole("button", { name: "Enlarge Item 2 of 5" });
  await until(
    () => second.press("Enter"),
    () => expect(page.getByRole("dialog", { name: "App Preview" })).toBeVisible({ timeout: 500 }),
  );
  await expect(page.getByRole("dialog")).toContainText("2 / 5");
  // The picture itself is there and large, even when its file has no size of its own.
  await expect.poll(async () => (await page.getByRole("dialog").locator("img").boundingBox())?.height ?? 0).toBeGreaterThan(600);
  await page.keyboard.press("Escape");
  await expect(second).toBeFocused();
});

test("read aloud never drops the keyboard's place", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: { speak() {}, cancel() {}, getVoices: () => [] } });
    Object.assign(window, { SpeechSynthesisUtterance: class {} });
  });
  await page.goto("/about");
  const menu = page.getByRole("banner").getByRole("button", { name: "Accessibility Options" });
  const start = page.getByRole("button", { name: "Read This Page" });
  await until(
    () => menu.click(),
    () => expect(start).toBeVisible({ timeout: 500 }),
  );
  await start.press("Enter");
  await expect(menu).toBeFocused();
  await page.getByRole("region", { name: "Read Aloud Player" }).getByRole("button", { name: "Stop Reading" }).press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test.describe("on a phone, by touch", () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true });

  test("the menu opens, closes with Escape and gives focus back; the gallery answers a tap", async ({ page }) => {
    await page.goto("/projects/sample-ios-app");
    await page.waitForLoadState("networkidle");
    const menu = page.getByRole("button", { name: "Menu", exact: true });
    await until(
      () => menu.tap(),
      () => expect(page.getByRole("navigation", { name: "Primary Navigation" })).toBeVisible({ timeout: 500 }),
    );
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();

    const gallery = page.locator("ul.carousel");
    await gallery.scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Enlarge Item 1 of 5" }).tap();
    await expect(page.getByRole("dialog")).toContainText("1 / 5");
    await page.getByRole("button", { name: "Close" }).tap();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});
