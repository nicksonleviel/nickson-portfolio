"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { SlidingPill } from "./sliding-pill";

export type StackCategory = { id: string; name: string; skills: { id: string; name: string; level: string; first: boolean }[] };

/**
 * Core stack: category pills filter a list of compact skill tags.
 * Categories and skills come from the CMS; nothing is hardcoded here.
 */
export function StackExplorer({
  categories,
  title,
  allLabel,
  filterLabel,
}: {
  categories: StackCategory[];
  title: string;
  allLabel: string;
  filterLabel: string;
}) {
  const [active, setActive] = useState("all");
  const pill = useId();
  const headingId = useId();
  const visible = active === "all" ? categories : categories.filter((c) => c.id === active);
  const all = visible.flatMap((c) => c.skills);
  const skills = [...all.filter((s) => s.first), ...all.filter((s) => !s.first)];
  const showFilters = categories.length > 1;

  return (
    <section aria-labelledby={headingId} className="border-t border-border-subtle py-12 sm:py-14">
      <div className="container-page">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 id={headingId} className="heading-lg">
              {title}
            </h2>
            <span className="font-mono text-[0.6875rem] text-muted">{categories.map((c) => c.name).join(" \u2022 ")}</span>
          </div>
          {showFilters && (
            <div
              data-pill-group
              role="group"
              aria-label={filterLabel}
              className="inline-flex max-w-full flex-wrap gap-1 self-start rounded-[1.25rem] border border-[var(--glass-border)] bg-[var(--glass-fill)] p-1 sm:self-auto"
            >
              {[{ id: "all", name: allLabel }, ...categories].map((c) => {
                const on = c.id === active;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActive(c.id)}
                    className={cn(
                      "press relative h-8 sm:h-7 rounded-full px-3 font-mono text-[0.6875rem] font-medium",
                      on ? "text-accent-foreground" : "text-muted hover:text-foreground",
                    )}
                  >
                    {on && <SlidingPill id={pill} className="bg-accent" />}
                    <span className="relative">{c.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <ul className="flex flex-wrap gap-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {skills.map((s) => (
              <motion.li
                key={s.id}
                layout="position"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                title={s.level || undefined}
                className="inline-flex h-8 items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] px-3.5 font-mono text-[0.6875rem] font-medium text-foreground transition-colors duration-[var(--duration-fast)] hover:border-accent hover:text-accent-text"
              >
                {s.name}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
    </section>
  );
}