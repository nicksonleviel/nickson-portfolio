/** How far a slide is from the middle, in slides: 0 in the middle, 1 a neighbour, never more than 2. */
export function slideDistance(offset: number, width: number): number {
  if (width <= 0) return 0;
  return Math.min(Math.abs(offset) / width, 2);
}

/**
 * Where a mouse drag lands. The slide under the middle wins. A short drag or a quick flick that
 * did not get that far still moves one slide, so the row never feels stuck.
 */
export function dragTarget({ from, nearest, moved, speed, total }: { from: number; nearest: number; moved: number; speed: number; total: number }): number {
  const clamp = (i: number) => Math.min(Math.max(i, 0), total - 1);
  if (nearest !== from) return clamp(nearest);
  const flicked = Math.abs(speed) > 0.35 && Math.abs(moved) > 12;
  if (Math.abs(moved) > 48 || flicked) return clamp(from - Math.sign(moved));
  return clamp(from);
}
