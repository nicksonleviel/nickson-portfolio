"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Accessibility, Square, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useContrast } from "./contrast";
import { canRead, readerState, serverReaderState, startReading, stopReading, subscribeReader } from "./reader";
import { SlidingPill } from "./sliding-pill";

export type AccessibilityLabels = {
  button: string;
  title: string;
  contrast: string;
  standard: string;
  increased: string;
  contrastHint: string;
  readAloud: string;
  start: string;
  stop: string;
  readHint: string;
  roleButton: string;
  roleLink: string;
  selected: string;
};

const never = () => () => {};

/** Contrast and read aloud, behind one button in the navigation bar. */
export function AccessibilityMenu({ labels }: { labels: AccessibilityLabels }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const pill = useId();
  const { contrast, setContrast } = useContrast();
  const reading = useSyncExternalStore(subscribeReader, readerState, serverReaderState).status !== "idle";
  // The server cannot know whether this browser can speak.
  const speech = useSyncExternalStore(never, canRead, () => false);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: globalThis.PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={root}
      data-noread=""
      // Tabbing out of the panel closes it.
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={labels.button}
        title={labels.button}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen(!open)}
        className={cn("press grid size-9 place-items-center rounded-full hover:bg-elevated hover:text-foreground", open ? "bg-elevated text-foreground" : "text-muted")}
      >
        <Accessibility aria-hidden className="size-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="group"
            aria-label={labels.title}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96, transition: { duration: 0.14 } }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 top-[calc(100%+0.5rem)] w-[min(19rem,100%)] origin-top-right rounded-xl border border-[var(--glass-border)] bg-surface p-4 shadow-glass"
          >
            <p className="mb-2 text-sm font-semibold text-foreground" id={`${panelId}-contrast`}>
              {labels.contrast}
            </p>
            <div data-pill-group role="group" aria-labelledby={`${panelId}-contrast`} className="grid grid-cols-2 gap-1 rounded-full bg-background p-1">
              {(
                [
                  ["standard", labels.standard],
                  ["more", labels.increased],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={contrast === value}
                  onClick={() => setContrast(value)}
                  className={cn("press relative h-9 rounded-full px-2 text-[0.8125rem] font-medium", contrast === value ? "text-accent-foreground" : "text-muted hover:text-foreground")}
                >
                  {contrast === value && <SlidingPill id={pill} className="bg-accent" />}
                  <span className="relative">{label}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted">{labels.contrastHint}</p>

            {speech && (
              <>
                <p className="mb-2 mt-4 border-t border-border pt-4 text-sm font-semibold text-foreground">{labels.readAloud}</p>
                <button
                  type="button"
                  onClick={() => {
                    if (reading) return stopReading();
                    setOpen(false);
                    // The panel goes, so focus returns to the button that opened it.
                    trigger.current?.focus();
                    startReading({ button: labels.roleButton, link: labels.roleLink, selected: labels.selected });
                  }}
                  className="press flex h-10 w-full items-center justify-center gap-2 rounded-full border border-border-strong text-[0.8125rem] font-medium text-foreground hover:bg-elevated"
                >
                  {reading ? <Square aria-hidden className="size-3.5" /> : <Volume2 aria-hidden className="size-4" />}
                  {reading ? labels.stop : labels.start}
                </button>
                <p className="mt-2 text-xs leading-relaxed text-muted">{labels.readHint}</p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
