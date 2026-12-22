"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";

/** How long the indicator stays bright after the last scroll, like on iOS. */
const QUIET_MS = 900;

/**
 * A device screen whose screenshot is taller than the screen. It scrolls up and down by finger,
 * trackpad, mouse wheel or keyboard, and shows an iOS-style indicator on the right: a capsule as
 * long as the visible share of the screenshot, brighter while it moves. A soft shade at the bottom
 * says there is more below, and goes once the end is reached.
 *
 * Sideways movement is left to the carousel around it. Only the position values change while
 * scrolling (no re-render), so the indicator keeps up with the finger.
 */
export function ScrollingScreen({ children, label }: { children: ReactNode; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const quiet = useRef(0);
  const frame = useRef(0);

  const paint = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const visible = el.clientHeight / Math.max(el.scrollHeight, 1);
    const travel = Math.max(el.scrollHeight - el.clientHeight, 1);
    el.style.setProperty("--thumb", visible.toFixed(4));
    el.style.setProperty("--at", (el.scrollTop / travel).toFixed(4));
    el.toggleAttribute("data-end", el.scrollTop >= travel - 2);
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // The image arrives after the first paint, so the sizes are read again when it does.
    const observer = new ResizeObserver(paint);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    paint();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      window.clearTimeout(quiet.current);
    };
  }, [paint]);

  const onScroll = () => {
    const el = box.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(paint);
    el.setAttribute("data-scrolling", "");
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => el.removeAttribute("data-scrolling"), QUIET_MS);
  };

  return (
    <div
      ref={box}
      onScroll={onScroll}
      // Up, down, Home and End scroll it once it has focus. Left and right still move the carousel.
      // A sideways swipe passes on to the carousel, so the screen must not stop it (no overscroll-x).
      tabIndex={0}
      aria-label={label}
      className="scrolling-screen absolute inset-0 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <div>{children}</div>
      <span aria-hidden className="scrolling-screen-shade" />
      <span aria-hidden className="scrolling-screen-track">
        <span className="scrolling-screen-thumb" />
      </span>
    </div>
  );
}
