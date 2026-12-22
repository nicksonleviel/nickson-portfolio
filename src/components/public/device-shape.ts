import type { AppDevice, MediaRef } from "@/lib/validation/content";

/**
 * Portrait screen shapes (short side / long side). `usual` is used when the files are some other
 * shape; `min` and `max` cover the screens Apple really ships, so a screenshot from any of them
 * fills its frame without black bars.
 */
export const DEVICES: Record<AppDevice, { usual: number; min: number; max: number; radius: number; bezel: number }> = {
  iphone: { usual: 1179 / 2556, min: 0.455, max: 0.57, radius: 0.12, bezel: 0.026 },
  // iPads run from about 0.66 (mini) to 0.75, and have a wider, even border.
  ipad: { usual: 3 / 4, min: 0.65, max: 0.77, radius: 0.045, bezel: 0.036 },
  // A browser window, always wider than tall: from very wide monitors to 4:3.
  website: { usual: 10 / 16, min: 0.42, max: 0.76, radius: 0.018, bezel: 0.006 },
};

type Size = Pick<MediaRef, "width" | "height">;

export const isLandscape = (media: Size) => !!media.width && !!media.height && media.width > media.height;

/**
 * The short / long shape of one app's device, taken from its own screenshots so that the border
 * is the same on all four sides. The first file with a real screen shape decides.
 */
export function deviceShape(device: AppDevice, files: Size[]): number {
  const { usual, min, max } = DEVICES[device];
  for (const file of files) {
    if (!file.width || !file.height) continue;
    // A tall picture in a browser is a long page or a phone view, not the window's shape.
    if (device === "website" && file.height > file.width) continue;
    const shape = Math.min(file.width, file.height) / Math.max(file.width, file.height);
    if (shape >= min && shape <= max) return shape;
  }
  return usual;
}
