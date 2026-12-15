"use client";

import { useLayoutEffect, useRef } from "react";
import { useReducedMotionConfig } from "motion/react";
import { cn } from "@/lib/utils";

type Place = { left: number; top: number; width: number; height: number; at: number };

/** Where each pill last was, per group. */
const places = new WeakMap<Element, Map<string, Place>>();

/** An older place belongs to an earlier visit to the group, so the new pill simply appears. */
const MAX_AGE = 600;

/**
 * The background of the selected item in a group. Render it inside the selected item
 * only: pills with the same `id` slide from the old item to the new one.
 * The group needs `data-pill-group`. The item and its label both need `relative`, so the label stays above the pill.
 *
 * Places are measured inside the group, never on the page: the page may scroll to the top
 * at the same moment, and the pill must not fly in from there.
 */
export function SlidingPill({ id, className }: { id: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const still = useReducedMotionConfig() ?? false;

  useLayoutEffect(() => {
    const pill = ref.current;
    const group = pill?.closest("[data-pill-group]");
    if (!pill || !group) return;
    const measure = (): Place => {
      const a = pill.getBoundingClientRect();
      const b = group.getBoundingClientRect();
      return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height, at: performance.now() };
    };
    const known = places.get(group) ?? new Map<string, Place>();
    places.set(group, known);

    const from = known.get(id);
    const to = measure();
    let slide: Animation | undefined;
    if (!still && from && to.at - from.at < MAX_AGE) {
      slide = pill.animate(
        [
          { translate: `${from.left - to.left}px ${from.top - to.top}px`, width: `${from.width}px`, height: `${from.height}px` },
          { translate: "0 0", width: `${to.width}px`, height: `${to.height}px` },
        ],
        { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }
    // Measured while it leaves, so a pill that is still moving continues from where it is.
    return () => {
      known.set(id, measure());
      slide?.cancel();
    };
  }, [id, still]);

  return <span ref={ref} aria-hidden data-pill="" className={cn("absolute inset-0 rounded-full", className)} />;
}
