"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, X } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { idle: Copy, copied: Check, failed: X };
const never = () => () => {};

/** Copies a contact detail. It sits next to the normal link, which keeps working on its own. */
export function CopyButton({
  value,
  labels,
  className,
}: {
  value: string;
  labels: { copy: string; copied: string; failed: string };
  className?: string;
}) {
  // Only offered where it can work: after the scripts have loaded, in a browser with a clipboard.
  const available = useSyncExternalStore(never, () => !!navigator.clipboard, () => false);
  const [state, setState] = useState<keyof typeof ICONS>("idle");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    setState(await navigator.clipboard.writeText(value).then(() => "copied" as const, () => "failed" as const));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  }

  if (!available) return null;
  const Icon = ICONS[state];

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span role="status" className="font-mono text-[0.6875rem] text-accent-text">
        {state !== "idle" && labels[state]}
      </span>
      <button
        type="button"
        onClick={copy}
        aria-label={labels.copy}
        title={labels.copy}
        className="press relative grid size-9 place-items-center rounded-full text-muted after:absolute after:-inset-1 after:content-[''] hover:bg-background hover:text-foreground"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={state}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.4 }}
            transition={{ type: "spring", stiffness: 520, damping: 26 }}
            className={cn("grid place-items-center", state === "copied" && "text-accent-text")}
          >
            <Icon className="size-4" aria-hidden />
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}
