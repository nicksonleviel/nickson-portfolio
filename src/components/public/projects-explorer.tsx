"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./section";
import { SlidingPill } from "./sliding-pill";
import { ProjectCard, type ProjectCardData } from "./project-card";

type Filter = { id: string; label: string };

/**
 * Archive header, category pills and grid. Only categories that contain
 * published projects are offered. Filtering is client-side (layout + fade).
 */
export function ProjectsExplorer({
  projects,
  filters,
  eyebrow,
  title,
  labels,
}: {
  projects: ProjectCardData[];
  filters: Filter[];
  eyebrow: string;
  title: string;
  labels: { filter: string; all: string; emptyFiltered: string; shown: string };
}) {
  const [active, setActive] = useState("all");
  const pill = useId();
  const visible = active === "all" ? projects : projects.filter((p) => p.category === active);
  const showFilters = filters.length > 1;

  return (
    <div className="container-page pb-16 pt-12 sm:pt-16">
      <div className="mb-8 flex flex-col gap-5 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Eyebrow className="mb-3">{eyebrow}</Eyebrow>
          <h1 className="heading-xl text-[clamp(1.875rem,3vw+0.5rem,2.5rem)]">{title}</h1>
        </div>
        {showFilters && (
          <div data-pill-group role="group" aria-label={labels.filter} className="flex flex-wrap gap-2">
            {[{ id: "all", label: `${labels.all} (${projects.length})` }, ...filters].map((f) => {
              const on = f.id === active;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActive(f.id)}
                  className={cn(
                    "press relative h-8 rounded-full border px-4 font-mono text-[0.8125rem] font-medium tracking-wide",
                    on
                      ? "border-transparent text-accent-foreground"
                      : "border-[var(--glass-border)] text-muted hover:border-border-strong hover:text-foreground",
                  )}
                >
                  {on && <SlidingPill id={pill} className="-inset-px bg-accent" />}
                  <span className="relative">{f.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* The cards are level three headings: this keeps the outline unbroken. */}
      <h2 className="sr-only">{title}</h2>

      <p role="status" className="sr-only">
        {active === "all" ? "" : labels.shown.replace("{count}", String(visible.length))}
      </p>

      <motion.ul layout className="grid gap-5 sm:grid-cols-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((p, i) => (
            <motion.li
              key={p.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <ProjectCard data={p} priority={i < 2} showTech className="h-72 sm:h-80" />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>

      {visible.length === 0 && <p className="py-12 text-center text-sm text-muted">{labels.emptyFiltered}</p>}
    </div>
  );
}