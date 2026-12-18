"use client";

import { motion, useReducedMotionConfig } from "motion/react";
import { cn } from "@/lib/utils";

export type LanguageItem = { id: string; name: string; label: string; /** 1 (elementary) to 5 (native). */ level: number };

const STEPS = 5;

/**
 * Spoken languages: the name, the level in words, and a five-step meter. The meter fills
 * one step after another when it scrolls into view. The words carry the meaning; the meter
 * only shows it at a glance, so it is hidden from screen readers.
 */
export function LanguageList({ items, className }: { items: LanguageItem[]; className?: string }) {
  const still = useReducedMotionConfig() ?? false;
  if (items.length === 0) return null;
  return (
    <ul className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((item, row) => (
        <li key={item.id} className="flex items-center justify-between gap-5 rounded-xl bg-surface px-5 py-4">
          <div className="min-w-0">
            <p className="truncate text-[1.0625rem] font-semibold tracking-tight">{item.name}</p>
            <p className="mt-0.5 text-[0.9375rem] text-muted">{item.label}</p>
          </div>
          {/* The meter box is watched, not the bars: a bar at zero height never counts as on screen. */}
          <motion.span
            aria-hidden
            className="flex shrink-0 gap-1"
            initial={still ? false : "empty"}
            whileInView="full"
            viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          >
            {Array.from({ length: STEPS }, (_, i) => (
              <span key={i} className="h-5 w-1.5 overflow-hidden rounded-full bg-elevated">
                {i < item.level && (
                  <motion.span
                    className="block size-full origin-bottom rounded-full bg-accent"
                    variants={{ empty: { scaleY: 0 }, full: { scaleY: 1 } }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: row * 0.06 + i * 0.07 }}
                  />
                )}
              </span>
            ))}
          </motion.span>
        </li>
      ))}
    </ul>
  );
}
