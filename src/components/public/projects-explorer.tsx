"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { ProjectCard, type ProjectCardData } from "./project-card";

type Filter = { id: string; label: string };

/**
 * Category filter + grid. Only categories that contain published projects are
 * offered. Filtering is client-side and animated (layout + fade, ~220ms).
 */
export function ProjectsExplorer({
  projects,
  filters,
  labels,
}: {
  projects: ProjectCardData[];
  filters: Filter[];
  labels: { filter: string; all: string; emptyFiltered: string };
}) {
  const [active, setActive] = useState("all");
  const visible = active === "all" ? projects : projects.filter((p) => p.category === active);
  const showFilters = filters.length > 1;

  return (
    <div>
      {showFilters && (
        <div role="group" aria-label={labels.filter} className="-mx-1 mb-8 flex flex-wrap gap-2 px-1">
          {[{ id: "all", label: labels.all }, ...filters].map((f) => {
            const on = f.id === active;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => setActive(f.id)}
                className={cn(
                  "relative h-10 rounded-md border px-4 text-[0.8125rem] transition-colors duration-[var(--duration-fast)]",
                  on ? "border-transparent text-foreground" : "border-border text-muted hover:border-border-strong hover:text-foreground",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="filter-pill"
                    className="absolute inset-0 rounded-md bg-elevated"
                    transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
                  />
                )}
                <span className="relative">{f.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <motion.ul layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6" aria-live="polite">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((p, i) => (
            <motion.li
              key={p.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <ProjectCard data={p} priority={i < 3} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      {visible.length === 0 && <p className="py-12 text-center text-sm text-muted">{labels.emptyFiltered}</p>}
    </div>
  );
}
