"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { RATES, readerState, serverReaderState, setRate, stepReading, stopReading, subscribeReader, toggleReading } from "./reader";

export type ReadAloudLabels = { player: string; pause: string; resume: string; stop: string; previous: string; next: string; speed: string };

/** The player that appears while the page is being read. Leaving the page stops the reading. */
export function ReadAloudBar({ labels }: { labels: ReadAloudLabels }) {
  const { status, index, total, rate } = useSyncExternalStore(subscribeReader, readerState, serverReaderState);
  const pathname = usePathname();

  useEffect(() => {
    window.addEventListener("pagehide", stopReading);
    return () => {
      window.removeEventListener("pagehide", stopReading);
      stopReading();
    };
  }, [pathname]);

  const button = "press grid size-10 place-items-center rounded-full text-foreground hover:bg-elevated";

  return (
    <AnimatePresence>
      {status !== "idle" && (
        <motion.div
          role="region"
          aria-label={labels.player}
          data-noread=""
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-3 bottom-4 z-40 mx-auto w-fit max-w-full overflow-hidden rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill-solid)] shadow-glass backdrop-blur-xl"
        >
          <div className="flex items-center gap-1 px-2 py-1.5">
            <button type="button" className={button} aria-label={labels.previous} onClick={() => stepReading(-1)}>
              <SkipBack aria-hidden className="size-4" />
            </button>
            <button type="button" className="press grid size-11 place-items-center rounded-full bg-accent text-accent-foreground hover:bg-accent-hover hover:text-accent-hover-foreground" aria-label={status === "playing" ? labels.pause : labels.resume} onClick={toggleReading}>
              {status === "playing" ? <Pause aria-hidden className="size-4" /> : <Play aria-hidden className="size-4" />}
            </button>
            <button type="button" className={button} aria-label={labels.next} onClick={() => stepReading(1)}>
              <SkipForward aria-hidden className="size-4" />
            </button>
            <span className="min-w-16 text-center font-mono text-[0.8125rem] font-medium tabular-nums text-muted">
              {index + 1} / {total}
            </span>
            <button
              type="button"
              className="press h-10 min-w-14 rounded-full px-2 font-mono text-[0.8125rem] font-semibold text-foreground hover:bg-elevated"
              aria-label={`${labels.speed}: ${rate}x`}
              onClick={() => setRate(RATES[(RATES.indexOf(rate as (typeof RATES)[number]) + 1) % RATES.length])}
            >
              {rate}x
            </button>
            <button type="button" className={button} aria-label={labels.stop}
              onClick={() => {
                stopReading();
                // The player goes with this button.
                document.getElementById("content")?.focus({ preventScroll: true });
              }}
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
          <div aria-hidden className="h-0.5 bg-accent transition-[width] duration-[var(--duration-slow)]" style={{ width: `${((index + 1) / total) * 100}%` }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
