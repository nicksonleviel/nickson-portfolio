import { expect, test, type Page } from "@playwright/test";
import { deflateSync } from "node:zlib";

/** A tiny valid 8 x 8 PNG of one colour. */
function png(rgb: [number, number, number]): Buffer {
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let x = 0xffffffff;
    for (const v of buf) x = table[(x ^ v) & 0xff] ^ (x >>> 8);
    return (x ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(8, 0);
  header.writeUInt32BE(8, 4);
  header[8] = 8;
  header[9] = 2;
  const raw = Buffer.alloc(8 * 25);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) raw.set(rgb, y * 25 + 1 + x * 3);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const tile = (page: Page, name: string) => page.getByRole("button", { name: new RegExp(name.replace(".", "\\.")) });

test("media can be deleted one at a time or several at once, and assets in use explain where they are used", async ({ page }) => {
  await page.goto("/admin/media");
  await expect(page.getByText(/Prototype mode: PNG/)).toBeVisible();
  const names = ["delete-red.png", "delete-green.png", "delete-blue.png"];
  const colours: [number, number, number][] = [
    [220, 20, 20],
    [20, 200, 20],
    [20, 20, 220],
  ];
  // Files set before the page's scripts have loaded are ignored, so try until the upload list appears.
  await expect(async () => {
    await page.locator("input[type=file]").setInputFiles(names.map((name, i) => ({ name, mimeType: "image/png", buffer: png(colours[i]) })));
    await expect(page.getByRole("list", { name: "Uploads" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  for (const name of names) await expect(tile(page, name)).toHaveCount(1, { timeout: 30_000 });

  // One at a time: the first click asks, the second deletes.
  await tile(page, "delete-red.png").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("cannot be undone");
  await dialog.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText("Deleted from the library and Cloudinary")).toBeVisible();
  await expect(tile(page, "delete-red.png")).toHaveCount(0);

  // An asset the site uses cannot be deleted, and says where it is used. Make one the share image first.
  await page.goto("/admin/seo");
  await expect(async () => {
    await page.getByRole("button", { name: "Choose image" }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("dialog").getByRole("button", { name: /delete-green\.png/ }).click();
  await page.getByRole("button", { name: /Save draft/ }).click();
  await expect(page.getByText("All changes saved to draft.")).toBeVisible();
  await page.goto("/admin/media");
  const used = page.locator("li", { has: tile(page, "delete-green.png") });
  await expect(used.getByText("In draft")).toBeVisible();
  await expect(async () => {
    await used.getByRole("button").click();
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(dialog.getByRole("button", { name: "Delete", exact: true })).toBeDisabled();
  await expect(dialog.getByText("SEO share image")).toBeVisible();
  await page.keyboard.press("Escape");

  // Several at once: everything not in use. Assets in use cannot be picked.
  await page.getByRole("button", { name: "Select", exact: true }).click();
  await expect(used.getByRole("button")).toBeDisabled();
  await page.getByRole("button", { name: /Select all unused/ }).click();
  await expect(page.getByText(/^\d+ selected$/)).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText(/assets? deleted from the library and Cloudinary/)).toBeVisible();
  await expect(tile(page, "delete-blue.png")).toHaveCount(0);
  // The one in use stays.
  await expect(tile(page, "delete-green.png")).toHaveCount(1);
});
