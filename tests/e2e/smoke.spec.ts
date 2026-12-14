import { expect, test } from "@playwright/test";

test("a visitor can go from the home page to a case study", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sample Developer");
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);

  await page.getByRole("button", { name: "Software Engineering" }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("link", { name: /Sample Backend Service/ }).click();
  await expect(page).toHaveURL(/\/projects\/sample-web-service$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sample Backend Service");
  expect(problems).toEqual([]);
});

test("Indonesian pages are served under /id", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Switch language to Bahasa Indonesia" }).click();
  await expect(page).toHaveURL(/\/id$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "id");
  await expect(page.getByText("Pengembang iOS", { exact: true }).first()).toBeVisible();
});

test("unknown projects answer 404", async ({ page }) => {
  expect((await page.goto("/projects/does-not-exist"))?.status()).toBe(404);
});

test("the search engine files are available", async ({ request }) => {
  expect(await (await request.get("/sitemap.xml")).text()).toContain("/projects/sample-ios-app");
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the home page content is visible", async ({ page }) => {
    await page.goto("/");
    // toBeVisible() ignores opacity, which is exactly how the content used to be hidden.
    const faded = page.locator("main .rise-in, main [data-reveal]");
    expect(await faded.count()).toBeGreaterThan(5);
    for (const element of await faded.all()) await expect(element).toHaveCSS("opacity", "1");
  });
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("nothing is cut off at the side", async ({ page }) => {
    await page.goto("/");
    const panel = page.locator("main dl").first();
    await expect(panel).toBeVisible();
    const inside = await panel.evaluate((el) => {
      const a = el.getBoundingClientRect();
      const b = el.parentElement!.getBoundingClientRect();
      return a.left >= b.left && a.right <= b.right;
    });
    expect(inside).toBe(true);
    for (const path of ["/", "/projects", "/about", "/projects/sample-ios-app"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(375);
    }
  });
});

test("publishing makes a draft project public, and a rollback removes it", async ({ page }) => {
  const draftProject = "/projects/sample-draft-only";
  expect((await page.goto(draftProject))?.status()).toBe(404);

  await page.goto("/admin/publishing");
  await page.getByRole("banner").getByRole("button", { name: "Publish" }).click();
  await page.getByLabel("Version note").fill("Smoke test");
  await page.getByRole("button", { name: "Publish now" }).click();
  await expect(page.getByText("Published. The live site now shows this version.")).toBeVisible();
  expect((await page.goto(draftProject))?.status()).toBe(200);

  await page.goto("/admin/publishing");
  await page.getByRole("listitem").filter({ hasText: "Version 2" }).getByRole("button", { name: "Restore" }).click();
  await page.getByRole("button", { name: "Restore this version" }).click();
  await expect(page.getByText("Version 2 is now live")).toBeVisible();
  expect((await page.goto(draftProject))?.status()).toBe(404);
});
