"use client";

import { useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp } from "lucide-react";
import { readerState, serverReaderState, subscribeReader } from "./reader";

const subscribe = (changed: () => void) => {
  window.addEventListener("scroll", changed, { passive: true });
  window.addEventListener("resize", changed);
  return () => {
    window.removeEventListener("scroll", changed);
    window.removeEventListener("resize", changed);
  };
};

/** Appears once the visitor is well down a page. Hidden while the read aloud player takes that space. */
export function BackToTop({ label }: { label: string }) {
  const far = useSyncExternalStore(subscribe, () => window.scrollY > window.innerHeight * 1.2, () => false);
  const reading = useSyncExternalStore(subscribeReader, readerState, serverReaderState).status !== "idle";

  return (
    <AnimatePresence>
      {far && !reading && (
        <motion.button
          type="button"
          aria-label={label}
          title={label}
          data-noread=""
          initial={{ opacity: 0, y: 12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.9 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => {
            // Keyboard users continue from the top too, not from the button that is about to go.
            document.getElementById("content")?.focus({ preventScroll: true });
            // Follows the CSS scroll-behavior, which respects reduced motion.
            window.scrollTo({ top: 0 });
          }}
          className="press group fixed bottom-4 right-4 z-30 grid size-11 place-items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill-solid)] text-foreground shadow-glass backdrop-blur-xl hover:border-accent"
        >
          <ArrowUp aria-hidden className="size-4 transition-transform duration-[var(--duration-base)] group-hover:-translate-y-0.5" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
