"use client";

import { useEffect, useId, useState } from "react";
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
      <ol data-pill-group className="sticky top-28 space-y-0.5 border-l border-border">
        {sections.map((s, i) => {
          const on = s.id === active;
          return (
            <li key={s.id} className="relative">
              {on && <SlidingPill id={pill} className="-left-px right-auto w-0.5 bg-accent" />}
              <a
                href={`#section-${s.id}`}
                aria-current={on ? "location" : undefined}
                className={cn(
                  "flex min-h-8 items-baseline gap-2.5 py-1.5 pl-4 font-mono text-[0.8125rem] leading-snug transition-colors duration-[var(--duration-base)] hover:text-accent-text",
                  on ? "text-foreground" : "text-muted",
                )}
              >
                {/* Drawn by CSS: the numbering is for the eye. */}
                <span aria-hidden data-n={`${String(i + 1).padStart(2, "0")} //`} className="shrink-0 before:content-[attr(data-n)]" />
                <span className="line-clamp-2">{s.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
