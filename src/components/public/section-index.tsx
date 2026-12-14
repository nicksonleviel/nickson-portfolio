"use client";

import { useEffect, useId, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { SlidingPill } from "./sliding-pill";

/** Case study index. Marks the section the visitor is reading. */
export function SectionIndex({ sections, label }: { sections: { id: string; title: string }[]; label: string }) {
  const [active, setActive] = useState<string | null>(null);
  const pill = useId();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * 0.35;
      const reached = sections.filter((s) => (document.getElementById(`section-${s.id}`)?.getBoundingClientRect().top ?? Infinity) <= line);
      setActive(reached.at(-1)?.id ?? null);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  return (
    <nav aria-label={label} className="hidden lg:block">
      <motion.ol layoutRoot className="sticky top-28 space-y-0.5 border-l border-border">
        {sections.map((s, i) => {
          const on = s.id === active;
          return (
            <li key={s.id} className="relative">
              {on && <SlidingPill id={pill} className="-left-px right-auto w-0.5 bg-accent" />}
              <a
                href={`#section-${s.id}`}
                aria-current={on ? "location" : undefined}
                className={cn(
                  "flex min-h-8 items-baseline gap-2.5 py-1.5 pl-4 font-mono text-[0.6875rem] leading-snug transition-colors duration-[var(--duration-base)] hover:text-accent-text",
                  on ? "text-foreground" : "text-muted",
                )}
              >
                <span className="shrink-0">{`${String(i + 1).padStart(2, "0")} //`}</span>
                <span className="line-clamp-2">{s.title}</span>
              </a>
            </li>
          );
        })}
      </motion.ol>
    </nav>
  );
}
