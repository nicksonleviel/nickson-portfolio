"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import type { Locale, MediaRef } from "@/lib/validation/content";
import { cn } from "@/lib/utils";
import { dragTarget, slideDistance } from "./carousel-math";
import { Lightbox } from "./lightbox";

export type Slide = {
  id: string;
  /** CSS width of the slide, such as "min(16rem, 70vw)". */
  width: string;
  content: ReactNode;
  /** A screenshot that can be enlarged. Slides without it (the video) keep their own controls. */
  zoom?: MediaRef;
  /** The screen scrolls up and down by itself. In the middle, only the enlarge badge opens it, so scrolling reaches the screen. */
  scrolls?: boolean;
};

export type CarouselLabels = {
  previous: string;
  next: string;
  /** With {number} and {total}. */
  goTo: string;
  enlarge: string;
  close: string;
  hint: string;
  /** With {from} and {total}. */
  position: string;
  /** With {from}, {to} and {total}. */
  range: string;
};

const fill = (text: string, number: number, total: number) => text.replace("{number}", String(number)).replace("{total}", String(total));

/** The width from which a row layout shows several slides. Matches the `lg:` classes below. */
const WIDE = "(min-width: 1024px)";
const subscribeWide = (changed: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/**
 * One slide in the middle, sharp and large. Its neighbours sit back, smaller, dimmed and a little
 * blurred (globals.css, `.carousel-slide`, driven by the `--d` set here while the row moves).
 *
 * The row is an ordinary scroller, so fingers and trackpads work by themselves. A mouse drags it,
 * a click on a neighbour brings it to the middle, and the arrows, dots and arrow keys do the same.
 *
 * With `row`, wide screens show three or four slides side by side, all sharp, and the arrows
 * move by that many. Narrow screens keep the one-in-the-middle layout.
 */
export function Carousel({ heading, label, slides, labels, locale, row = false }: { heading: ReactNode; label: string; slides: Slide[]; labels: CarouselLabels; locale: Locale; row?: boolean }) {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  /** Where the row is heading, so several quick presses count from there and not from where it is. */
  const wanted = useRef<number | null>(null);
  const drag = useRef<{ x: number; left: number; from: number; moved: boolean; last: { x: number; at: number }; speed: number } | null>(null);
  const dragged = useRef(false);
  const settle = useRef(0);
  const returnTo = useRef(0);
  const total = slides.length;
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  const inRow = row && wide;
  /** How many slides are wholly in view, and whether the row can move further either way. */
  const [view, setView] = useState({ shown: 1, start: true, end: false });

  const items = () => Array.from(list.current?.children ?? []) as HTMLElement[];

  /** Marks each slide with its distance from the middle, and notes which one is there. */
  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    const middle = el.scrollLeft + el.clientWidth / 2;
    const children = Array.from(el.children) as HTMLElement[];
    children.forEach((item) => {
      const offset = item.offsetLeft + item.offsetWidth / 2 - middle;
      item.style.setProperty("--d", slideDistance(offset, item.offsetWidth).toFixed(3));
      item.style.setProperty("--side", offset < 0 ? "-1" : "1");
    });
    setActive(nearestIndex(el, inRow));
    const whole = children.filter((item) => item.offsetLeft >= el.scrollLeft - 2 && item.offsetLeft + item.offsetWidth <= el.scrollLeft + el.clientWidth + 2).length;
    const next = { shown: Math.max(whole, 1), start: el.scrollLeft <= 2, end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 2 };
    setView((v) => (v.shown === next.shown && v.start === next.start && v.end === next.end ? v : next));
  }, [inRow]);

  useEffect(() => {
    const el = list.current;
    if (!el) return;
    let frame = 0;
    let idle = 0;
    const onScroll = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        measure();
      });
      window.clearTimeout(idle);
      idle = window.setTimeout(() => (wanted.current = null), 160);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      window.clearTimeout(idle);
      window.clearTimeout(settle.current);
    };
  }, [measure]);

  // A video stops when it leaves the middle, and is skipped by the Tab key while it is away.
  useEffect(() => {
    items().forEach((item, i) => {
      for (const video of item.querySelectorAll("video")) {
        const seen = inRow ? i >= active && i < active + view.shown : i === active;
        if (!seen) video.pause();
        video.tabIndex = seen ? 0 : -1;
      }
    });
  }, [active, inRow, view.shown]);

  const goTo = useCallback((index: number) => {
    const el = list.current;
    const next = Math.min(Math.max(index, 0), (el?.children.length ?? 1) - 1);
    const item = el?.children[next] as HTMLElement | undefined;
    if (!el || !item) return;
    wanted.current = next;
    // "auto" follows the element's CSS scroll-behavior, which respects reduced motion.
    el.scrollTo({ left: inRow ? item.offsetLeft : item.offsetLeft + item.offsetWidth / 2 - el.clientWidth / 2, behavior: "auto" });
  }, [inRow]);
  // The arrows move a whole screenful in a row.
  const step = (by: number) => goTo((wanted.current ?? active) + by * (inRow ? view.shown : 1));
  const atStart = inRow ? view.start : active === 0;
  const atEnd = inRow ? view.end : active === total - 1;
  const last = Math.min(active + (inRow ? view.shown : 1), total);
  const where = (last - active > 1 ? labels.range : labels.position)
    .replace("{from}", String(active + 1))
    .replace("{to}", String(last))
    .replace("{total}", String(total));

  const onKeyDown = (e: KeyboardEvent) => {
    // The video's own controls use the same keys.
    if (e.target instanceof HTMLVideoElement) return;
    // Inside a screenshot that scrolls, Home and End go to its top and bottom.
    if ((e.key === "Home" || e.key === "End") && e.target instanceof HTMLElement && e.target.closest(".scrolling-screen")) return;
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "Home") goTo(0);
    else if (e.key === "End") goTo(total - 1);
    else return;
    e.preventDefault();
  };

  // Fingers scroll the row by themselves. A mouse has to be followed by hand.
  const onPointerDown = (e: PointerEvent<HTMLUListElement>) => {
    dragged.current = false;
    if (e.pointerType !== "mouse" || e.button !== 0 || e.target instanceof HTMLVideoElement) return;
    window.clearTimeout(settle.current);
    wanted.current = null;
    drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft, from: active, moved: false, last: { x: e.clientX, at: e.timeStamp }, speed: 0 };
  };
  const onPointerMove = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    if (!d) return;
    const el = e.currentTarget;
    // The button was let go outside the window.
    if (e.buttons === 0) return release(e);
    if (!d.moved) {
      // A few pixels of wobble is still a click.
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true;
      dragged.current = true;
      el.setPointerCapture(e.pointerId);
      el.style.scrollSnapType = "none";
      el.style.scrollBehavior = "auto";
      setDragging(true);
    }
    const time = Math.max(e.timeStamp - d.last.at, 1);
    d.speed = (e.clientX - d.last.x) / time;
    d.last = { x: e.clientX, at: e.timeStamp };
    el.scrollLeft = d.left - (e.clientX - d.x);
  };
  const release = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    const el = e.currentTarget;
    setDragging(false);
    el.style.removeProperty("scroll-behavior");
    const paused = e.timeStamp - d.last.at > 90;
    goTo(dragTarget({ from: d.from, nearest: nearestIndex(el, inRow), moved: e.clientX - d.x, speed: paused ? 0 : d.speed, total }));
    // Snapping stays off until the slide has arrived, or it would jump there.
    settle.current = window.setTimeout(() => el.style.removeProperty("scroll-snap-type"), 600);
  };

  const images = slides.flatMap((s) => (s.zoom ? [s.zoom] : []));
  const button =
    "press grid size-11 place-items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] text-foreground hover:border-accent aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-[var(--glass-border)]";

  return (
    <>
      <div className="container-page">{heading}</div>
      <div className="container-page">
        <ul
          ref={list}
          aria-label={label}
          data-layout={row ? "row" : "focus"}
          tabIndex={total > 1 ? 0 : undefined}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={release}
          onPointerCancel={release}
          onDragStart={(e) => e.preventDefault()}
          // Ends of the row fade out instead of being cut off.
          className={cn(
            "carousel relative mt-4 flex snap-x snap-mandatory select-none items-center gap-4 overflow-x-auto overscroll-x-contain scroll-smooth rounded-xl py-6 [scrollbar-width:none] motion-reduce:scroll-auto sm:gap-6",
            row && "lg:snap-proximity lg:gap-6",
            total > 1 && (dragging ? "cursor-grabbing [&_button]:cursor-grabbing" : "cursor-grab"),
          )}
        >
          {slides.map((slide, i) => {
            const on = inRow || i === active;
            const zoomIndex = slide.zoom ? images.indexOf(slide.zoom) : -1;
            return (
              <li
                key={slide.id}
                data-active={i === active ? "" : undefined}
                aria-current={!inRow && i === active ? "true" : undefined}
                // The first values match the first paint, before anything is measured.
                style={{ "--w": slide.width, "--d": Math.min(i, 2), "--side": 1 } as CSSProperties}
                className={cn(
                  "w-[var(--w)] shrink-0 snap-center first:ms-[calc(50%-var(--w)/2)] last:me-[calc(50%-var(--w)/2)]",
                  // Three whole screens and part of a fourth, then four and part of a fifth. A short set sits in the middle.
                  row && "lg:w-[calc((100%-4.5rem)/3.35)] lg:snap-start lg:first:ms-auto lg:last:me-auto xl:w-[calc((100%-6rem)/4.3)]",
                )}
              >
                {/* In a row the column sets the count, and a short window can still make the device smaller than it. */}
                <div className={cn("carousel-slide group relative", row && "lg:mx-auto lg:max-w-[var(--w)]")}>
                  {slide.content}
                  {(slide.zoom || !on) && (
                    <button
                      type="button"
                      // One name per picture, wherever it sits: a screen reader is not told how the row looks.
                      aria-label={fill(slide.zoom ? labels.enlarge : labels.goTo, i + 1, total)}
                      onClick={(e) => {
                        if (dragged.current) return;
                        // A mouse or finger on a neighbour brings it in first. A keyboard or screen reader (detail 0) opens it.
                        if (zoomIndex >= 0 && (on || e.detail === 0)) setZoomed(zoomIndex);
                        else goTo(i);
                      }}
                      // The whole list already takes the arrow keys, so only the middle slide needs a Tab stop.
                      tabIndex={on ? 0 : -1}
                      className={cn("absolute inset-0 rounded-[2rem]", on ? "cursor-zoom-in" : "cursor-pointer", on && slide.scrolls && "pointer-events-none")}
                    >
                      {on && (
                        <span
                          aria-hidden
                          className="pointer-events-auto absolute bottom-4 right-4 grid size-9 place-items-center rounded-full bg-black/70 text-white opacity-0 transition-[opacity,scale] duration-[var(--duration-base)] group-hover:opacity-100 group-focus-within:opacity-100 [scale:0.8] group-hover:[scale:1] group-focus-within:[scale:1] pointer-coarse:opacity-100 pointer-coarse:[scale:1]"
                        >
                          <Expand className="size-4" />
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {total > 1 && (
          <div className="mt-2 flex items-center justify-center gap-3 sm:gap-5" data-noread="">
            {/* aria-disabled keeps keyboard focus on the button when the end is reached. */}
            <button type="button" className={button} aria-label={labels.previous} aria-disabled={atStart} onClick={() => step(-1)}>
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            {/* One dot per slide makes no sense when several are on show. */}
            <ul className={cn("flex items-center", row && "lg:hidden")}>
              {slides.map((slide, i) => (
                <li key={slide.id}>
                  <button
                    type="button"
                    aria-label={fill(labels.goTo, i + 1, total)}
                    aria-current={i === active ? "step" : undefined}
                    onClick={() => goTo(i)}
                    className="group grid h-11 min-w-6 place-items-center px-0.5"
                  >
                    <span
                      className={cn(
                        "h-2 rounded-full transition-[width,background-color] duration-[var(--duration-slow)] ease-[var(--ease-out)]",
                        i === active ? "w-7 bg-accent" : "w-2 bg-border-strong group-hover:bg-muted",
                      )}
                    />
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className={button} aria-label={labels.next} aria-disabled={atEnd} onClick={() => step(1)}>
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
        )}
        {total > 1 && (
          <p className="mt-2 text-center font-mono text-[0.8125rem] font-medium text-muted" data-noread="">
            <span aria-hidden className="tabular-nums">
              {active + 1}
              {last - active > 1 && `\u2013${last}`} / {total}
            </span>
            <span className="sr-only" aria-live="polite">
              {where}
            </span>
            <span aria-hidden className="ml-3 max-sm:hidden">
              {labels.hint}
            </span>
          </p>
        )}
      </div>

      <Lightbox
        images={images}
        index={zoomed}
        onIndexChange={setZoomed}
        onClose={() => {
          // The row follows, so the visitor returns to the picture they were looking at.
          const slide = slides.findIndex((s) => s.zoom && s.zoom === images[zoomed ?? 0]);
          returnTo.current = slide;
          setZoomed(null);
          if (slide >= 0 && !(inRow && slide >= active && slide < active + view.shown)) goTo(slide);
        }}
        locale={locale}
        // Back to the button of the picture last shown, so reading carries on from there.
        focusTarget={() => list.current?.children[returnTo.current]?.querySelector("button") ?? list.current}
        labels={{ title: label, close: labels.close, previous: labels.previous, next: labels.next }}
      />
    </>
  );
}

/** The slide closest to the middle right now, or in a row, to its start. */
function nearestIndex(el: HTMLElement, fromStart: boolean): number {
  const middle = el.scrollLeft + el.clientWidth / 2;
  const distances = (Array.from(el.children) as HTMLElement[]).map((item) =>
    fromStart ? Math.abs(item.offsetLeft - el.scrollLeft) : Math.abs(item.offsetLeft + item.offsetWidth / 2 - middle),
  );
  return distances.indexOf(Math.min(...distances));
}
