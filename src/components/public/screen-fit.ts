import type { MediaRef } from "@/lib/validation/content";

/**
 * How an image sits on a device screen that keeps its own shape (`ratio` is width / height).
 * A screenshot of nearly that shape fills the screen. Anything else is shown whole, in the centre.
 */
export function screenFit(media: Pick<MediaRef, "width" | "height">, ratio: number, tolerance = 0.02): "object-cover" | "object-contain" {
  if (!media.width || !media.height) return "object-contain";
  return Math.abs(media.width / media.height / ratio - 1) <= tolerance ? "object-cover" : "object-contain";
}
