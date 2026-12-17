"use client";

import { motion, MotionConfig } from "motion/react";
import { createContext, Fragment, useContext, type CSSProperties, type ReactNode } from "react";
import type { Appearance } from "@/lib/validation/content";

type MotionLevel = Appearance["motion"];

const MotionLevelContext = createContext<MotionLevel>("subtle");

/** Scroll reveal per intensity. The CSS entrance in globals.css (.rise-in) uses the same values. */
const REVEAL = {
  subtle: { distance: 12, duration: 0.32 },
  normal: { distance: 24, duration: 0.56 },
} as const;

/** Honors prefers-reduced-motion for every Motion component below it. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Applies the administrator's animation intensity to everything below it. "off" also stops movement in Motion components. */
export function MotionLevelProvider({ level, children }: { level: MotionLevel; children: ReactNode }) {
  return (
    <MotionLevelContext value={level}>
      <MotionConfig reducedMotion={level === "off" ? "always" : "user"}>{children}</MotionConfig>
    </MotionLevelContext>
  );
}

export const useMotionLevel = () => useContext(MotionLevelContext);

/** Heading text that rises word by word at the top of a page. CSS only, like `<Reveal immediate>`. */
export function RisingWords({ text, delay = 0 }: { text: string; delay?: number }) {
  if (useMotionLevel() === "off") return text;
  return text.split(/\s+/).map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="rise-in inline-block" style={{ animationDelay: `calc(var(--intro-delay, 0s) + ${delay + Math.min(i, 8) * 0.06}s)` }}>
        {word}
      </span>
    </Fragment>
  ));
}

/**
 * Gentle reveal: a short rise and fade, once.
 *
 * Content below the fold waits until it scrolls into view, which needs JavaScript.
 * Set `immediate` for content at the top of a page: it uses a CSS animation, so
 * the text appears without waiting for scripts to load.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as = "div",
  immediate = false,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "section";
  immediate?: boolean;
}) {
  const level = useMotionLevel();

  if (level === "off") {
    const Plain = as;
    return <Plain className={className}>{children}</Plain>;
  }
  if (immediate) {
    const Plain = as;
    // The opening animation (site-intro.tsx) sets --intro-delay, so the page settles in as the intro opens onto it.
    const style: CSSProperties | undefined = delay ? { animationDelay: `calc(var(--intro-delay, 0s) + ${delay}s)` } : undefined;
    return (
      <Plain className={["rise-in", className].filter(Boolean).join(" ")} style={style}>
        {children}
      </Plain>
    );
  }

  const Comp = motion[as];
  const { distance, duration } = REVEAL[level];
  return (
    <Comp
      data-reveal=""
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -8% 0px" }}
      transition={{ duration, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}
