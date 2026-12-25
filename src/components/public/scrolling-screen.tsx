"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** How long the indicator stays bright after the last scroll, like on iOS. */
const QUIET_MS = 900;

/** Share of rows that must be black for a column to count as part of a side bar. */
const BAR_SHARE = 0.97;

/**
 * How much of the picture's width is plain black bars down its left and right edges, as shares
 * of the width (0 to 0.25 each). Screen recordings and some exports add them. Returns 0 and 0
 * when the picture cannot be read (another site without permission) or has no bars.
 */
async function blackSides(src: string): Promise<{ left: number; right: number }> {
  try {
    const probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.src = src;
    await probe.decode();
    // A small copy is enough to find the bars, and much quicker to read.
    const width = Math.min(probe.naturalWidth, 200);
    const height = Math.round((probe.naturalHeight * width) / probe.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    if (!g) return { left: 0, right: 0 };
    g.drawImage(probe, 0, 0, width, height);
    const { data } = g.getImageData(0, 0, width, height);
    const black = (x: number) => {
      let n = 0;
      for (let y = 0; y < height; y++) {
        const i = (y * width + x) * 4;
        if (data[i] + data[i + 1] + data[i + 2] < 24) n++;
      }
      return n / height >= BAR_SHARE;
    };
    let left = 0;
    while (left < width / 4 && black(left)) left++;
    let right = 0;
    while (right < width / 4 && black(width - 1 - right)) right++;
    return { left: left / width, right: right / width };
  } catch {
    return { left: 0, right: 0 };
  }
}

/**
 * A device screen whose screenshot is taller than the screen. It scrolls up and down by finger,
 * trackpad, mouse wheel or keyboard, and shows an iOS-style indicator on the right: a capsule as
 * long as the visible share of the screenshot, brighter while it moves. A soft shade at the bottom
 * says there is more below, and goes once the end is reached.
 *
 * A capture with black bars down its sides is widened past the screen edges, so the app itself
 * fills the screen from edge to edge.
 *
 * Sideways movement is left to the carousel around it. Only the position values change while
 * scrolling (no re-render), so the indicator keeps up with the finger.
 */
export function ScrollingScreen({ children, label }: { children: ReactNode; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const quiet = useRef(0);
  const frame = useRef(0);
  const [bars, setBars] = useState({ left: 0, right: 0 });

  const paint = useCallback(() => {
    const el = box.current;
    if (!el) return;
    const visible = el.clientHeight / Math.max(el.scrollHeight, 1);
    const travel = Math.max(el.scrollHeight - el.clientHeight, 1);
    el.style.setProperty("--thumb", visible.toFixed(4));
    el.style.setProperty("--at", (el.scrollTop / travel).toFixed(4));
    el.toggleAttribute("data-end", el.scrollTop >= travel - 2);
  }, []);

  // The bars are found once the image has arrived.
  useEffect(() => {
    const img = box.current?.querySelector("img");
    if (!img) return;
    let cancelled = false;
    const find = () => void blackSides(img.currentSrc || img.src).then((found) => !cancelled && setBars(found));
    if (img.complete && img.naturalWidth) find();
    else img.addEventListener("load", find, { once: true });
    return () => {
      cancelled = true;
      img.removeEventListener("load", find);
    };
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

  // The picture is made wider by the bars' share, and moved left by the left bar, so the bars
  // fall outside the screen (which clips sideways) and the app lines up with both edges.
  const keep = 1 - bars.left - bars.right;
  const crop: CSSProperties | undefined =
    bars.left + bars.right > 0 ? { width: `${(100 / keep).toFixed(3)}%`, marginLeft: `${((-100 * bars.left) / keep).toFixed(3)}%` } : undefined;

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
      <div style={crop}>{children}</div>
      <span aria-hidden className="scrolling-screen-shade" />
      <span aria-hidden className="scrolling-screen-track">
        <span className="scrolling-screen-thumb" />
      </span>
    </div>
  );
}
