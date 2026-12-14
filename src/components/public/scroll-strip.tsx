"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

/**
 * A row that scrolls sideways by touch, trackpad, keyboard or the two buttons.
 * The buttons appear only when the row is wider than the page.
 */
export function ScrollStrip({
  heading,
  label,
  labels,
  children,
}: {
  heading: ReactNode;
  label: string;
  labels: { previous: string; next: string };
  children: ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, []);

  const scrolls = !edge.start || !edge.end;
  // "auto" follows the element's CSS scroll-behavior, which respects reduced motion.
  const move = (direction: 1 | -1) => ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.7, behavior: "auto" });
  const button =
    "grid size-10 place-items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] text-foreground transition-colors duration-[var(--duration-fast)] hover:border-accent aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-[var(--glass-border)]";

  return (
    <>
      <div className="container-page flex min-h-10 items-center justify-between gap-4">
        {heading}
        {scrolls && (
          <div className="hidden gap-2 sm:flex">
            {/* aria-disabled keeps keyboard focus on the button when the end is reached. */}
            <button type="button" className={button} aria-label={labels.previous} aria-disabled={edge.start} onClick={() => move(-1)}>
              <ArrowLeft className="size-4" aria-hidden />
            </button>
            <button type="button" className={button} aria-label={labels.next} aria-disabled={edge.end} onClick={() => move(1)}>
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
      <div className="container-page">
        <ul
          ref={ref}
          aria-label={label}
          tabIndex={scrolls ? 0 : undefined}
          // Fades the side that has more to show.
          style={scrolls ? { maskImage: `linear-gradient(to right, ${edge.start ? "#000" : "transparent"}, #000 3rem, #000 calc(100% - 3rem), ${edge.end ? "#000" : "transparent"})` } : undefined}
          className="scroll-thin -mx-3 mt-5 flex snap-x snap-proximity items-center gap-5 overflow-x-auto scroll-smooth scroll-px-3 rounded-xl px-3 pb-5 pt-2 motion-reduce:scroll-auto sm:gap-7"
        >
          {children}
        </ul>
      </div>
    </>
  );
}
