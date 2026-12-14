"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * The background of the selected item in a group. Render it inside the selected item
 * only: pills with the same `id` slide from the old item to the new one.
 * The item and its label both need `relative`, so the label stays above the pill.
 */
export function SlidingPill({ id, className }: { id: string; className?: string }) {
  return (
    <motion.span
      aria-hidden
      data-pill=""
      layoutId={id}
      initial={false}
      style={{ borderRadius: 999 }}
      transition={{ type: "spring", stiffness: 480, damping: 38, mass: 0.9 }}
      className={cn("absolute inset-0", className)}
    />
  );
}
