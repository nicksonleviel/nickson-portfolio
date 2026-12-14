"use client";

import { useEffect, useRef } from "react";

/**
 * Mouse-only details for the public site: a soft light that follows the pointer
 * behind the page, and cards (`data-tilt`) that lean towards it.
 *
 * One listener serves the whole page. It only sets positions, the look lives in
 * globals.css. Touch, pen and reduced motion get nothing.
 */
export function PointerEffects() {
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const light = glow.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let card: HTMLElement | null = null;
    let last: PointerEvent | null = null;

    const release = () => {
      card?.style.removeProperty("--tilt-x");
      card?.style.removeProperty("--tilt-y");
      card?.removeAttribute("data-tilting");
      card = null;
    };
    const hide = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      release();
      light?.removeAttribute("data-on");
    };
    const paint = () => {
      frame = 0;
      if (!last) return;
      const { clientX: x, clientY: y, target } = last;
      light?.style.setProperty("translate", `${x}px ${y}px`);
      light?.setAttribute("data-on", "");

      const next = target instanceof Element ? target.closest<HTMLElement>("[data-tilt]") : null;
      if (next !== card) release();
      if (!next) return;
      card = next;
      const box = next.getBoundingClientRect();
      const px = (x - box.left) / box.width;
      const py = (y - box.top) / box.height;
      // From -1 to 1. The stylesheet decides how many degrees that is.
      next.style.setProperty("--tilt-x", (1 - py * 2).toFixed(3));
      next.style.setProperty("--tilt-y", (px * 2 - 1).toFixed(3));
      next.style.setProperty("--spot-x", `${(px * 100).toFixed(1)}%`);
      next.style.setProperty("--spot-y", `${(py * 100).toFixed(1)}%`);
      next.setAttribute("data-tilting", "");
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduced.matches) return hide();
      last = event;
      frame ||= requestAnimationFrame(paint);
    };

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
      hide();
    };
  }, []);

  return <div ref={glow} aria-hidden className="pointer-glow" />;
}
