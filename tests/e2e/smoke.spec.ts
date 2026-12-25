import { expect, test, type Locator, type Page } from "@playwright/test";

/** Text typed before the page's scripts have loaded is ignored by the form, so type until the button reacts. */
async function fillUntilEnabled(field: Locator, value: string, button: Locator) {
  await expect(async () => {
    await field.fill("");
    await field.fill(value);
    await expect(button).toBeEnabled({ timeout: 500 });
  }).toPass();
}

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

test("switching language keeps the chosen mode and reports no errors", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await page.goto("/projects");
  const html = page.locator("html");
  await expect(async () => {
    await page.getByRole("banner").getByRole("button", { name: "Switch to light mode" }).click({ timeout: 1000 });
    await expect(html).toHaveAttribute("data-mode", "light", { timeout: 1000 });
  }).toPass();
  await page.getByRole("link", { name: "Switch language to Bahasa Indonesia" }).click();
  await expect(html).toHaveAttribute("lang", "id");
  await expect(html).toHaveAttribute("data-mode", "light");
  expect(problems).toEqual([]);
});

test("the menu highlight slides sideways, also when the page was scrolled", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await nav.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    window.scrollTo({ top: 600, behavior: "instant" });
    const seen: { left: number; top: number }[] = [];
    Object.assign(window, { seen });
    const watch = () => {
      const pill = document.querySelector("header [aria-current=page] [data-pill]");
      const group = pill?.closest("[data-pill-group]")?.getBoundingClientRect();
      const box = pill?.getBoundingClientRect();
      if (box && group) seen.push({ left: Math.round(box.left - group.left), top: Math.round(box.top - group.top) });
      requestAnimationFrame(watch);
    };
    watch();
  });
  await nav.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await page.waitForTimeout(800);
  const seen = await page.evaluate(() => (window as unknown as { seen: { left: number; top: number }[] }).seen);
  expect(new Set(seen.map((s) => s.left)).size).toBeGreaterThan(3);
  expect(Math.max(...seen.map((s) => Math.abs(s.top)))).toBeLessThanOrEqual(3);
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

  test("the navigation works", async ({ page }) => {
    await page.goto("/projects/sample-ios-app");
    await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about$/);
  });
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("nothing is cut off at the side", async ({ page }) => {
    await page.goto("/about");
    // The picture frame must stay inside its column.
    const panel = page.locator('main svg[viewBox="0 0 480 480"]').first();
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

test("the administrator can add a focus and tag a project with it", async ({ page }) => {
  await page.goto("/admin/focus");
  const add = page.getByRole("button", { name: "Add", exact: true });
  await fillUntilEnabled(page.getByLabel("New focus"), "AI Engineer", add);
  await page.getByLabel("Link code").fill("ai");
  await add.click();
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("All changes saved to draft.")).toBeVisible();

  await page.goto("/admin/projects/p3");
  await page.getByRole("group", { name: "Project focus" }).getByRole("button", { name: "AI Engineer" }).click();
  await page.getByRole("tab", { name: "App showcase" }).click();
  await page.getByLabel("TestFlight link").fill("https://example.com");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Use the public TestFlight link").first()).toBeVisible();
  await page.getByLabel("TestFlight link").fill("https://testflight.apple.com/join/AbCd1234");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Project saved to draft")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("button", { name: "AI Engineer" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("/admin/focus");
  await expect(page.getByRole("region", { name: "AI Engineer" })).toContainText("1 project");
});

test("a focus link puts matching work first and stays on while browsing", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.getByRole("article").first()).toContainText("Sample iOS App");
  const total = await page.getByRole("article").count();

  await page.goto("/projects?focus=software");
  await expect(page.getByRole("article").first()).not.toContainText("Sample iOS App");
  await expect(page.getByRole("article")).toHaveCount(total);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/projects$/);

  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await nav.getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about\?focus=software$/);
  await page.getByRole("link", { name: "Switch language to Bahasa Indonesia" }).click();
  await expect(page).toHaveURL(/\/id\/about\?focus=software$/);

  expect((await page.goto("/?focus=unknown"))?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sample Developer");
  expect((await page.goto("/focus/software"))?.status()).toBe(404);
});

test("an application link reports visits and opened projects", async ({ page }) => {
  await page.goto("/admin/links");
  const create = page.getByRole("button", { name: "Create link" });
  await fillUntilEnabled(page.getByLabel("Name"), "Example company", create);
  await page.getByLabel("Link code").fill("k7f3qd");
  await page.getByLabel("Focus").selectOption({ label: "iOS Developer" });
  await create.click();
  const row = page.getByRole("listitem", { name: "Example company" });
  await expect(row).toContainText("/?focus=ios&ref=k7f3qd");
  await expect(row).toContainText("Not opened yet");

  // The browser only reports views in production, so the same messages are sent here by hand.
  await page.evaluate(async () => {
    const send = (body: object) => fetch("/api/analytics/collect", { method: "POST", body: JSON.stringify(body) });
    await send({ path: "/", ref: "k7f3qd", visit: true });
    await send({ path: "/projects/sample-ios-app", ref: "k7f3qd" });
  });
  await page.reload();
  await expect(row).toContainText("1 visit");
  await expect(row.getByRole("list", { name: "Projects opened" })).toContainText("Sample iOS App");
});

test("an app project shows its screenshots, store links and Smart App Banner, and other projects do not", async ({ page }) => {
  await page.goto("/projects/sample-ios-app");
  await expect(page.locator('meta[name="apple-itunes-app"]')).toHaveAttribute("content", "app-id=123456789");
  await expect(page.getByRole("link", { name: "View on the App Store" })).toHaveAttribute("href", /^https:\/\/apps\.apple\.com\//);
  await expect(page.getByRole("link", { name: "Try it on TestFlight" })).toBeVisible();

  const preview = page.getByRole("region", { name: "App Preview" });
  await expect(preview.getByRole("img")).toHaveCount(5);
  await expect(preview.getByRole("img", { name: "Screenshot 2 of 5" })).toBeVisible();
  await expect(preview.getByRole("button", { name: /^(Next|Previous)$/ })).toHaveCount(0);
  await preview.locator("ul.carousel").press("ArrowRight");
  await expect(preview).toContainText(/Showing Items? 2/);

  await page.goto("/projects/sample-web-service");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sample Backend Service");
  await expect(page.getByRole("region", { name: "App Preview" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /App Store|TestFlight/ })).toHaveCount(0);
  await expect(page.locator('meta[name="apple-itunes-app"]')).toHaveCount(0);
});

test("opening a project from its card animates the image, and the index follows the reader", async ({ page }) => {
  await page.addInitScript(() => {
    const start = Document.prototype.startViewTransition;
    Document.prototype.startViewTransition = function (options) {
      const transition = start.call(this, options);
      void transition.ready.then(() => document.documentElement.setAttribute("data-test-morph", "yes"));
      return transition;
    };
  });
  await page.goto("/projects");
  await page.getByRole("link", { name: /Sample Backend Service/ }).click();
  await expect(page).toHaveURL(/\/projects\/sample-web-service$/);
  await expect(page.locator("html")).toHaveAttribute("data-test-morph", "yes");

  await page.goto("/projects/sample-ios-app");
  const entry = page.getByRole("navigation", { name: "Project Sections" }).getByRole("link", { name: "Problem and objective" });
  await expect(entry).not.toHaveAttribute("aria-current");
  await entry.click();
  await expect(entry).toHaveAttribute("aria-current", "location");
});

/** Records the names of the CSS animations that run when the next view transition starts. */
async function recordPageAnimations(page: Page) {
  await page.addInitScript(() => {
    const start = Document.prototype.startViewTransition;
    Document.prototype.startViewTransition = function (options) {
      const transition = start.call(this, options);
      void transition.ready.then(() => {
        const names = document.getAnimations().map((a) => (a as CSSAnimation).animationName);
        document.documentElement.setAttribute("data-test-animations", names.join(" "));
      });
      return transition;
    };
  });
}

test("every page change fades and lifts the new page, and does nothing for visitors who prefer less motion", async ({ page }) => {
  await recordPageAnimations(page);
  await page.goto("/");
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator("html")).toHaveAttribute("data-test-animations", /page-out/);
  await expect(page.locator("html")).toHaveAttribute("data-test-animations", /page-fade/);
  await expect(page.locator("html")).toHaveAttribute("data-test-animations", /page-rise/);

  const reduced = await page.context().newPage();
  await reduced.emulateMedia({ reducedMotion: "reduce" });
  await recordPageAnimations(reduced);
  await reduced.goto("/");
  // A click before the scripts are ready is an ordinary page load, with no transition to record.
  await reduced.waitForLoadState("networkidle");
  await reduced.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Projects" }).click();
  await expect(reduced).toHaveURL(/\/projects$/);
  await expect(reduced.locator("html")).toHaveAttribute("data-test-animations", /^(?!.*page-).*$/);
});
test("the email address can be copied, and its link still opens the mail app", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/contact");
  await expect(page.getByRole("link", { name: /hello@example\.com/ })).toHaveAttribute("href", "mailto:hello@example.com");
  await page.getByRole("button", { name: "Copy email address" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("hello@example.com");
});

test("cards lean towards the mouse, but not for visitors who prefer less motion", async ({ page }) => {
  await page.goto("/projects");
  const card = page.getByRole("article").first();
  // Moves until the page's scripts listen.
  await expect(async () => {
    await page.mouse.move(5, 5);
    await card.hover({ position: { x: 40, y: 40 } });
    await expect(card).toHaveAttribute("data-tilting", "", { timeout: 500 });
  }).toPass();

  await page.emulateMedia({ reducedMotion: "reduce" });
  await card.hover({ position: { x: 80, y: 80 } });
  await expect(card).not.toHaveAttribute("data-tilting");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the phone in the hero opens projects as apps (motion: ${reducedMotion})`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.emulateMedia({ reducedMotion });
    await page.goto("/");
    const phone = page.getByRole("group", { name: "Interactive phone with my projects" });
    const icon = phone.getByRole("button", { name: "Sample iOS App" });
    const close = phone.getByRole("button", { name: "Close app" });
    await expect(async () => {
      await icon.click({ timeout: 1000 });
      await expect(close).toBeVisible({ timeout: 1000 });
    }).toPass();
    const app = phone.getByRole("group", { name: "Sample iOS App" });
    await expect(app).toBeFocused();
    await app.getByRole("button", { name: "Next screen" }).click();
    await expect(app.getByRole("img", { name: "Sample screen 3" })).not.toBeInViewport();
    const strip = app.getByRole("list").first();
    const screen = () => strip.evaluate((el) => el.scrollLeft / el.clientWidth);
    await expect.poll(screen).toBe(1);
    await app.getByRole("button", { name: "Previous screen" }).click();
    await expect.poll(screen).toBe(0);
    // A mouse drag moves one screen. On the first, still-compiling page load the very first drag can
    // be missed, so it is tried again from the first screen. Each try measures where the strip is now:
    // a click retried while the app was opening can have scrolled the page.
    await expect(async () => {
      await strip.evaluate((el) => {
        el.scrollTo({ left: 0, behavior: "instant" });
        el.scrollIntoView({ block: "center" });
      });
      const box = (await strip.boundingBox())!;
      await page.mouse.move(box.x + 180, box.y + 150);
      await page.mouse.down();
      await page.mouse.move(box.x + 80, box.y + 150, { steps: 5 });
      await page.mouse.up();
      await expect.poll(screen, { timeout: 3000 }).toBe(1);
    }).toPass({ timeout: 30_000 });

    await page.keyboard.press("Escape");
    await expect(close).toHaveCount(0);
    await expect(icon).toBeFocused();

    await phone.getByRole("button", { name: "Contact" }).click();
    await phone.getByRole("button", { name: "Copy address" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Email copied" })).toHaveCount(1);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("hello@example.com");
    // The number opens a WhatsApp chat in a new tab, not a call.
    await expect(phone.getByRole("link", { name: /Message on WhatsApp/ })).toHaveAttribute("href", "https://wa.me/6280000000000");
    await expect(phone.getByRole("link", { name: /Call/ })).toHaveCount(0);
    await phone.getByRole("button", { name: "Copy number" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Number copied" })).toHaveCount(1);
    await close.click();

    // The phone's switch changes only the phone. The one in the navigation bar changes both.
    const html = page.locator("html");
    const toDark = phone.getByRole("button", { name: "Switch the phone to dark mode" });
    const toLight = phone.getByRole("button", { name: "Switch the phone to light mode" });
    const site = page.getByRole("banner");
    await toLight.click();
    await expect(toDark).toBeVisible();
    await expect(html).toHaveAttribute("data-mode", "dark");
    await expect(phone.locator(".phone-wallpaper")).toHaveCSS("color-scheme", "light");
    await site.getByRole("button", { name: "Switch to light mode" }).click();
    await expect(html).toHaveAttribute("data-mode", "light");
    await expect(toDark).toBeVisible();
    await site.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(toLight).toBeVisible();
    await expect(phone.locator(".phone-wallpaper")).toHaveCSS("color-scheme", "dark");

    await icon.click();
    await app.getByRole("link", { name: "View Details" }).click();
    await expect(page).toHaveURL(/\/projects\/sample-ios-app$/);
  });
}
