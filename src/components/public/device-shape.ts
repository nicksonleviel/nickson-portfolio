import type { AppDevice, MediaRef } from "@/lib/validation/content";

/** The iPhone frame's screen: 402 points wide, 874 high. */
export const IPHONE_SHAPE = 402 / 874;

/**
 * Portrait screen shapes (short side / long side). `usual` is used when the files are some other
 * shape; `min` and `max` cover the screens Apple really ships, so a screenshot from any of them
 * fills its frame without black bars.
 */
export const DEVICES: Record<AppDevice, { usual: number; min: number; max: number; radius: number; bezel: number }> = {
  // Always 402 × 874 points (iPhone 16 Pro / 17 Pro), whatever the files are.
  iphone: { usual: IPHONE_SHAPE, min: IPHONE_SHAPE, max: IPHONE_SHAPE, radius: 0.12, bezel: 0.026 },
  // iPads run from about 0.66 (mini) to 0.75, and have a wider, even border.
  ipad: { usual: 3 / 4, min: 0.65, max: 0.77, radius: 0.045, bezel: 0.036 },
  // A browser window, always wider than tall: from very wide monitors to 4:3.
  website: { usual: 10 / 16, min: 0.42, max: 0.76, radius: 0.018, bezel: 0.006 },
};

type Size = Pick<MediaRef, "width" | "height">;

export const isLandscape = (media: Size) => !!media.width && !!media.height && media.width > media.height;

/**
 * The shape of the frame around one file. An iPad screenshot gets a frame of its own shape, so an
 * app with screenshots from two iPad sizes shows both without bars or cropping. Anything else
 * (and an iPad file that is not a real iPad screen, such as a long capture) uses the app's shape.
 */
export function shapeFor(device: AppDevice, file: Size, appShape: number): number {
  if (device !== "ipad" || !file.width || !file.height) return appShape;
  const { min, max } = DEVICES.ipad;
  const shape = Math.min(file.width, file.height) / Math.max(file.width, file.height);
  return shape >= min && shape <= max ? shape : appShape;
}

/**
 * The short / long shape of one app's device, taken from its own screenshots so that the border
 * is the same on all four sides. The first file with a real screen shape decides.
 */
export function deviceShape(device: AppDevice, files: Size[]): number {
  const { usual, min, max } = DEVICES[device];
  // The iPhone frame has one fixed shape. Screenshots of another shape fit in it or scroll.
  if (device === "iphone") return usual;
  for (const file of files) {
    if (!file.width || !file.height) continue;
    // A tall picture in a browser is a long page or a phone view, not the window's shape.
    if (device === "website" && file.height > file.width) continue;
    const shape = Math.min(file.width, file.height) / Math.max(file.width, file.height);
    if (shape >= min && shape <= max) return shape;
  }
  return usual;
}
