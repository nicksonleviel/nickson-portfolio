import { expect, test, type Page } from "@playwright/test";

const active = (page: Page) => page.locator("ul.carousel > li[data-active]");

/** The picture now in front (or, in a row, first in view). */
const atItem = (page: Page, n: number) => expect(active(page).getByRole("button", { name: `Enlarge Item ${n} of 5` })).toHaveCount(1);

/** Waits until the page's scripts have measured the gallery. */
async function openGallery(page: Page) {
  await page.goto("/projects/sample-ios-app");
  const gallery = page.locator("ul.carousel");
  await gallery.scrollIntoViewIfNeeded();
  await expect(async () => {
    await gallery.press("End");
    await expect(page.locator("ul.carousel > li").first()).not.toHaveAttribute("data-active", "", { timeout: 500 });
  }).toPass();
  await gallery.press("Home");
  await atItem(page, 1);
  return gallery;
}

const opacity = (page: Page, i: number) =>
  page
    .locator("ul.carousel > li")
    .nth(i)
    .locator(".carousel-slide")
    .evaluate((el) => Number(getComputedStyle(el).opacity));

test.describe("the gallery on a narrow window", () => {
  test.use({ viewport: { width: 900, height: 900 } });

  test("shows one screenshot clearly and lets the neighbours sit back", async ({ page }) => {
    await openGallery(page);
    await page.mouse.move(0, 0);
    await expect.poll(() => opacity(page, 0)).toBeGreaterThan(0.99);
    await expect.poll(() => opacity(page, 1)).toBeLessThan(0.7);
    // Two away is out of sight, so never more than three are on show.
    await expect.poll(() => opacity(page, 2)).toBeLessThan(0.05);
    const blur = await page.locator("ul.carousel > li").nth(1).locator(".carousel-slide").evaluate((el) => getComputedStyle(el).filter);
    expect(blur).toContain("blur(3px)");
  });

  test("moves when dragged with the mouse, and selects nothing", async ({ page }) => {
    const gallery = await openGallery(page);
    const box = (await gallery.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 160, y, { steps: 8 });
    await page.mouse.up();
    await atItem(page, 2);
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? "")).toBe("");
    // Letting go after a drag is not a click: nothing opens.
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 160, y, { steps: 8 });
    await page.mouse.up();
    await atItem(page, 1);
  });

  test("works with its buttons, dots and keys, and enlarges a screenshot", async ({ page }) => {
    const gallery = await openGallery(page);
    const section = page.getByRole("region", { name: "App Preview" });

    await section.getByRole("button", { name: "Next", exact: true }).click();
    await atItem(page, 2);
    await section.getByRole("button", { name: "Show Item 4 of 5" }).click();
    await atItem(page, 4);
    await gallery.press("ArrowLeft");
    await atItem(page, 3);
    await expect(section).toContainText("Showing Item 3 of 5");

    const third = page.getByRole("button", { name: "Enlarge Item 3 of 5" });
    await third.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("3 / 5");
    await page.keyboard.press("ArrowRight");
    await expect(dialog).toContainText("4 / 5");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await atItem(page, 4);
    await expect(page.getByRole("button", { name: "Enlarge Item 4 of 5" })).toBeFocused();
  });
});

test("a laptop shows four phone screens side by side, all sharp", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await openGallery(page);
  const section = page.getByRole("region", { name: "App Preview" });
  await page.mouse.move(0, 0);
  for (let i = 0; i < 4; i++) await expect.poll(() => opacity(page, i)).toBe(1);
  const wholly = () =>
    page.locator("ul.carousel").evaluate((list) => {
      const box = list.getBoundingClientRect();
      return [...list.children].filter((c) => c.getBoundingClientRect().left >= box.left - 2 && c.getBoundingClientRect().right <= box.right + 2).length;
    });
  await expect.poll(wholly).toBe(4);
  await expect(section).toContainText("Showing Items 1 to 4 of 5");
  // One dot per picture means nothing when four are on show.
  await expect(section.getByRole("button", { name: "Show Item 1 of 5" })).toHaveCount(0);

  await section.getByRole("button", { name: "Next", exact: true }).click();
  await expect(section).toContainText("Showing Items 2 to 5 of 5");
  await expect(section.getByRole("button", { name: "Next", exact: true })).toHaveAttribute("aria-disabled", "true");

  // Any of them opens straight away.
  await section.getByRole("button", { name: "Enlarge Item 3 of 5" }).click();
  await expect(page.getByRole("dialog")).toContainText("3 / 5");
});

test("increased contrast is chosen in the menu and remembered", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-contrast", "standard");
  const background = () => html.evaluate((el) => getComputedStyle(el).getPropertyValue("--background").trim());
  const before = await background();

  await expect(async () => {
    await page.getByRole("banner").getByRole("button", { name: "Accessibility Options" }).click();
    await page.getByRole("button", { name: "Increased" }).click({ timeout: 500 });
  }).toPass();
  await expect(html).toHaveAttribute("data-contrast", "more");
  expect(await background()).toMatch(/^#000(000)?$/);
  expect(before).not.toMatch(/^#000(000)?$/);
  await page.keyboard.press("Escape");

  await page.reload();
  await expect(html).toHaveAttribute("data-contrast", "more");
});

test("the device's own contrast setting is followed until the visitor chooses", async ({ page }) => {
  await page.emulateMedia({ contrast: "more" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
});

test("read aloud reads the page in order, can be paused, and stops on leaving", async ({ page }) => {
  await page.addInitScript(() => {
    type Utterance = { text: string; onend?: () => void };
    const spoken: Utterance[] = [];
    Object.assign(window, { spoken });
    Object.defineProperty(window, "speechSynthesis", { value: { speak: (u: Utterance) => spoken.push(u), cancel() {}, getVoices: () => [] } });
    Object.assign(window, {
      SpeechSynthesisUtterance: class {
        constructor(public text: string) {}
      },
    });
  });
  await page.goto("/projects/sample-ios-app");
  const said = () => page.evaluate(() => (window as unknown as { spoken: { text: string }[] }).spoken.map((u) => u.text));
  const finish = () => page.evaluate(() => (window as unknown as { spoken: { onend?: () => void }[] }).spoken.at(-1)?.onend?.());

  await expect(async () => {
    await page.getByRole("banner").getByRole("button", { name: "Accessibility Options" }).click();
    await page.getByRole("button", { name: "Read This Page" }).click({ timeout: 500 });
  }).toPass();
  const player = page.getByRole("region", { name: "Read Aloud Player" });
  await expect(player).toContainText("1 /");
  await expect(page.locator("[data-reading]")).toHaveCount(1);
  for (let i = 0; i < 3; i++) await finish();
  const texts = await said();
  expect(texts.join(" ")).toContain("Sample iOS App");
  // Links and buttons are named as such.
  expect(texts[0]).toBe("Link: Back to Projects");
  // Controls with only an icon have nothing to read.
  expect(texts.join(" ")).not.toContain("Enlarge");
  await expect(player).toContainText("4 /");

  await player.getByRole("button", { name: "Pause Reading" }).click();
  await player.getByRole("button", { name: "Resume Reading" }).click();
  expect((await said()).at(-1)).toBe(texts.at(-1));

  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "About" }).click();
  await expect(player).toHaveCount(0);
  await expect(page.locator("[data-reading]")).toHaveCount(0);
});

test("a project shows its highlights and outcomes, one store button and the next project", async ({ page }) => {
  await page.goto("/projects/sample-ios-app");
  const results = page.getByRole("region", { name: "Highlights and Outcomes" });
  await expect(results.getByRole("list", { name: "Highlights" }).getByRole("listitem")).toHaveCount(2);
  await expect(results).toContainText("Sample outcome two");
  await expect(page.getByRole("link", { name: "View on the App Store" })).toHaveCount(1);
  await page.getByRole("link", { name: /Next Project/ }).click();
  await expect(page).toHaveURL(/\/projects\/sample-on-device-ml$/);
  await expect(page.getByRole("region", { name: "Highlights and Outcomes" })).toHaveCount(0);
});

test("certifications and awards are listed, and a certificate can be enlarged", async ({ page }) => {
  await page.goto("/about");
  const section = page.getByRole("region", { name: "Certifications & Awards" });
  await expect(section.getByRole("article")).toHaveCount(2);
  await expect(section.getByRole("link", { name: /Verify Credential/ })).toHaveAttribute("href", "https://example.com/verify");
  const view = section.getByRole("button", { name: "View Certificate: Sample Certification" });
  await expect(async () => {
    await view.click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.getByRole("button", { name: "Close" }).click();
  await expect(view).toBeFocused();
});

test("the administrator can add an award, and it appears in the preview", async ({ page }) => {
  await page.goto("/admin/certifications");
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    await page.getByRole("button", { name: "Add certification or award" }).first().click();
    await expect(dialog).toBeVisible({ timeout: 500 });
  }).toPass();
  await dialog.getByRole("button", { name: "Save to draft" }).click();
  await expect(dialog).toContainText("English title is required");
  await expect(dialog).toContainText("Issuer is required");

  await dialog.getByLabel("Type").selectOption("award");
  await dialog.getByLabel("Title (English)").fill("Test Prize");
  await dialog.getByLabel("Issuer").fill("Test Committee");
  await dialog.getByLabel("Date received").fill("2026-03");
  await dialog.getByRole("button", { name: "Save to draft" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Test Prize")).toBeVisible();

  await page.goto("/admin/preview/en/about");
  await expect(page.getByRole("region", { name: "Certifications & Awards" })).toContainText("Test Prize");
  await page.goto("/about");
  await expect(page.getByText("Test Prize")).toHaveCount(0);
});

/** The smallest valid PNG: one pixel. */
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpKIAAAAABJRU5ErkJggg==";
const png = (name: string) => ({ name, mimeType: "image/png", buffer: Buffer.from(PIXEL, "base64") });

test("images are uploaded right where they are used, and join the media library", async ({ page }) => {
  await page.goto("/admin/projects/p1");
  const upload = page.getByRole("button", { name: "Upload screenshot" });
  await expect(async () => {
    await page.getByRole("tab", { name: "App showcase" }).click();
    await expect(upload).toBeVisible({ timeout: 500 });
  }).toPass();
  const remove = page.getByRole("button", { name: "Remove screenshot" });
  await expect(remove).toHaveCount(5);

  // Several screenshots at once, through the button.
  const chooser = page.waitForEvent("filechooser");
  await upload.click();
  await (await chooser).setFiles([png("direct-one.png"), png("direct-two.png")]);
  await expect(remove).toHaveCount(7);

  // A description can be added on the spot.
  await page.getByRole("button", { name: "Describe screenshot 6" }).click();
  await page.getByRole("dialog").getByLabel("Alt text (English)").fill("A described screen");
  await page.getByRole("button", { name: "Use this description" }).click();
  await expect(page.getByText("A described screen")).toBeVisible();

  // One image, dropped onto a picker.
  const transfer = await page.evaluateHandle((base64) => {
    const data = new DataTransfer();
    data.items.add(new File([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], "dropped-icon.png", { type: "image/png" }));
    return data;
  }, PIXEL);
  await page.getByRole("button", { name: "Upload icon" }).dispatchEvent("drop", { dataTransfer: transfer });
  await expect(page.getByRole("button", { name: "Describe icon" })).toBeVisible();

  // Nothing above was saved to the project; the files are in the library all the same.
  page.on("dialog", (d) => void d.accept());
  await page.goto("/admin/media");
  for (const name of ["direct-one.png", "direct-two.png", "dropped-icon.png"]) await expect(page.getByText(name)).toBeVisible();
});

test("a file that is not an image is refused by the picker", async ({ page }) => {
  await page.goto("/admin/seo");
  const upload = page.getByRole("button", { name: /^Upload / });
  await expect(async () => {
    const chooser = page.waitForEvent("filechooser", { timeout: 500 });
    await upload.click();
    await (await chooser).setFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") });
  }).toPass();
  await expect(page.getByText("notes.txt: choose an image file.")).toBeVisible();
});

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });

  test("the new sections and menus stay inside the screen", async ({ page }) => {
    for (const path of ["/", "/about", "/projects/sample-ios-app", "/id/about"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(360);
    }
    await expect(async () => {
      await page.getByRole("banner").getByRole("button", { name: "Opsi Aksesibilitas" }).click();
      await expect(page.getByRole("button", { name: "Ditingkatkan" })).toBeVisible({ timeout: 500 });
    }).toPass();
    const panel = (await page.getByRole("group", { name: "Aksesibilitas" }).boundingBox())!;
    expect(panel.x).toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width).toBeLessThanOrEqual(360);
  });
});
