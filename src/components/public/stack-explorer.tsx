"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { cn } from "@/lib/utils";
import { LanguageList, type LanguageItem } from "./language-list";
import { Eyebrow } from "./section";
import { SlidingPill } from "./sliding-pill";

export type StackCategory = { id: string; name: string; skills: { id: string; name: string; level: string; first: boolean }[] };
export type StackGroup = { id: string; label: string; categories: StackCategory[] };

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Core stack: skills and spoken languages. A segmented control switches between them;
 * the content slides in from the side the visitor moved towards. Inside a half, category
 * pills filter the chips. Categories and skills come from the CMS; nothing is hardcoded here.
 */
export function StackExplorer({
  groups,
  eyebrow,
  title,
  allLabel,
  filterLabel,
  groupsLabel,
  shownLabel,
  languages = [],
  languagesLabel = "",
}: {
  groups: StackGroup[];
  /** The small label above the heading, as on the other sections. */
  eyebrow: string;
  /** Spoken languages, shown as a last tab with their own layout. */
  languages?: LanguageItem[];
  languagesLabel?: string;
  title: string;
  allLabel: string;
  filterLabel: string;
  groupsLabel: string;
  /** With {count}. */
  shownLabel: string;
}) {
  // The languages tab has no categories: its chips are replaced by the language list.
  const LANGUAGES = "languages";
  const shown: StackGroup[] = [
    ...groups.filter((g) => g.categories.some((c) => c.skills.length > 0)),
    ...(languages.length > 0 ? [{ id: LANGUAGES, label: languagesLabel, categories: [] }] : []),
  ];
  const [groupId, setGroupId] = useState(shown[0]?.id ?? "");
  const [active, setActive] = useState("all");
  // +1 when moving to a half further right, -1 to the left. The chips enter from that side.
  const [direction, setDirection] = useState(1);
  const still = useReducedMotionConfig() ?? false;
  const groupPill = useId();
  const pill = useId();
  const headingId = useId();

  const group = shown.find((g) => g.id === groupId) ?? shown[0];
  if (!group) return null;
  const categories = group.categories.filter((c) => c.skills.length > 0);
  const visible = active === "all" ? categories : categories.filter((c) => c.id === active);
  const all = visible.flatMap((c) => c.skills);
  // The same skill can sit in two categories; it is shown once.
  const unique = all.filter((s, i) => all.findIndex((x) => x.name.toLowerCase() === s.name.toLowerCase()) === i);
  const skills = [...unique.filter((s) => s.first), ...unique.filter((s) => !s.first)];
  const count = (g: StackGroup) => (g.id === LANGUAGES ? languages.length : new Set(g.categories.flatMap((c) => c.skills.map((s) => s.name.toLowerCase()))).size);

  const pickGroup = (id: string) => {
    if (id === group.id) return;
    setDirection(shown.findIndex((g) => g.id === id) > shown.findIndex((g) => g.id === group.id) ? 1 : -1);
    setGroupId(id);
    setActive("all");
  };
  const shift = still ? 0 : 28 * direction;
  // Tabs are one Tab stop: the arrow keys, Home and End move between them.
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const at = shown.findIndex((g) => g.id === group.id);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: shown.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + shown.length) % shown.length;
    pickGroup(shown[next].id);
    (e.currentTarget.children[next] as HTMLElement | undefined)?.focus();
  };

  return (
    <section aria-labelledby={headingId} className="py-12 sm:py-16">
      <div className="container-page">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          {/* Small label, then the heading, like every other section on the page. */}
          <div>
            <Eyebrow className="mb-3">{eyebrow}</Eyebrow>
            <h2 id={headingId} className="heading-lg">
              {title}
            </h2>
          </div>
          {shown.length > 1 && (
            <div
              data-pill-group
              role="tablist"
              onKeyDown={onTabKey}
              aria-label={groupsLabel}
              className="inline-flex max-w-full self-start overflow-x-auto rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] p-1 sm:self-auto"
            >
              {shown.map((g) => {
                const on = g.id === group.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    role="tab"
                    id={`${headingId}-tab-${g.id}`}
                    tabIndex={on ? 0 : -1}
                    aria-selected={on}
                    aria-controls={`${headingId}-panel`}
                    onClick={() => pickGroup(g.id)}
                    className={cn("press relative inline-flex h-9 items-center gap-2 rounded-full px-3 text-[0.875rem] font-medium sm:px-4 sm:text-[0.9375rem]", on ? "text-accent-foreground" : "text-muted hover:text-foreground")}
                  >
                    {on && <SlidingPill id={groupPill} className="bg-accent" />}
                    <span className="relative">{g.label}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "relative min-w-6 rounded-full px-1.5 font-mono max-sm:hidden text-[0.75rem] font-semibold leading-5 transition-colors duration-[var(--duration-base)]",
                        on ? "bg-[color-mix(in_srgb,var(--accent-foreground)_16%,transparent)]" : "bg-elevated",
                      )}
                    >
                      {count(g)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div id={`${headingId}-panel`} role={shown.length > 1 ? "tabpanel" : undefined} aria-labelledby={shown.length > 1 ? `${headingId}-tab-${group.id}` : undefined}>
          {/* The chips change in silence otherwise. */}
          <p role="status" className="sr-only">
            {group.id !== LANGUAGES && active !== "all" ? shownLabel.replace("{count}", String(skills.length)) : ""}
          </p>
          {categories.length > 1 && (
            <div data-pill-group role="group" aria-label={filterLabel} className="mb-5 flex flex-wrap gap-1.5">
              {[{ id: "all", name: allLabel }, ...categories].map((c) => {
                const on = c.id === active;
                return (
                  <button
                    key={`${group.id}-${c.id}`}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActive(c.id)}
                    className={cn("press relative h-8 rounded-full px-3.5 text-[0.875rem] font-medium", on ? "text-foreground" : "text-muted hover:text-foreground")}
                  >
                    {on && <SlidingPill id={pill} className="bg-elevated" />}
                    <span className="relative">{c.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          <AnimatePresence mode="wait" initial={false} custom={shift}>
            <motion.ul
              key={group.id}
              custom={shift}
              variants={{ enter: (x: number) => ({ opacity: 0, x }), show: { opacity: 1, x: 0 }, leave: (x: number) => ({ opacity: 0, x: -x }) }}
              initial="enter"
              animate="show"
              exit="leave"
              transition={{ duration: 0.28, ease: EASE }}
              className={group.id === LANGUAGES ? undefined : "flex flex-wrap gap-2"}
            >
              {group.id === LANGUAGES && (
                <li className="list-none">
                  <LanguageList items={languages} />
                </li>
              )}
              <AnimatePresence mode="popLayout" initial={false}>
                {skills.map((s, i) => (
                  <motion.li
                    key={s.id}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1, transition: { duration: 0.3, ease: EASE, delay: still ? 0 : Math.min(i, 14) * 0.018 } }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
                    title={s.level || undefined}
                    className="inline-flex h-9 items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] px-4 text-[0.875rem] font-medium text-foreground"
                  >
                    {s.name}
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
