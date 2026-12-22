"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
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
};

export type CarouselLabels = {
  previous: string;
  next: string;
  /** With {number} and {total}. */
  goTo: string;
  enlarge: string;
  close: string;
  hint: string;
};

const fill = (text: string, number: number, total: number) => text.replace("{number}", String(number)).replace("{total}", String(total));

/**
 * One slide in the middle, sharp and large. Its neighbours sit back, smaller, dimmed and a little
 * blurred (globals.css, `.carousel-slide`, driven by the `--d` set here while the row moves).
 *
 * The row is an ordinary scroller, so fingers and trackpads work by themselves. A mouse drags it,
 * a click on a neighbour brings it to the middle, and the arrows, dots and arrow keys do the same.
 */
export function Carousel({ heading, label, slides, labels, locale }: { heading: ReactNode; label: string; slides: Slide[]; labels: CarouselLabels; locale: Locale }) {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  /** Where the row is heading, so several quick presses count from there and not from where it is. */
  const wanted = useRef<number | null>(null);
  const drag = useRef<{ x: number; left: number; from: number; moved: boolean; last: { x: number; at: number }; speed: number } | null>(null);
  const dragged = useRef(false);
  const settle = useRef(0);
  const total = slides.length;

  const items = () => Array.from(list.current?.children ?? []) as HTMLElement[];

  /** Marks each slide with its distance from the middle, and notes which one is there. */
  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    const middle = el.scrollLeft + el.clientWidth / 2;
    let nearest = 0;
    let best = Infinity;
    (Array.from(el.children) as HTMLElement[]).forEach((item, i) => {
      const offset = item.offsetLeft + item.offsetWidth / 2 - middle;
      item.style.setProperty("--d", slideDistance(offset, item.offsetWidth).toFixed(3));
      item.style.setProperty("--side", offset < 0 ? "-1" : "1");
      if (Math.abs(offset) < best) {
        best = Math.abs(offset);
        nearest = i;
      }
    });
    setActive(nearest);
  }, []);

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
        if (i !== active) video.pause();
        video.tabIndex = i === active ? 0 : -1;
      }
    });
  }, [active]);

  const goTo = useCallback((index: number) => {
    const el = list.current;
    const next = Math.min(Math.max(index, 0), (el?.children.length ?? 1) - 1);
    const item = el?.children[next] as HTMLElement | undefined;
    if (!el || !item) return;
    wanted.current = next;
    // "auto" follows the element's CSS scroll-behavior, which respects reduced motion.
    el.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - el.clientWidth / 2, behavior: "auto" });
  }, []);
  const step = (by: number) => goTo((wanted.current ?? active) + by);

  const onKeyDown = (e: KeyboardEvent) => {
    // The video's own controls use the same keys.
    if (e.target instanceof HTMLVideoElement) return;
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
    goTo(dragTarget({ from: d.from, nearest: nearestIndex(el), moved: e.clientX - d.x, speed: paused ? 0 : d.speed, total }));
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
            total > 1 && (dragging ? "cursor-grabbing [&_button]:cursor-grabbing" : "cursor-grab"),
          )}
        >
          {slides.map((slide, i) => {
            const on = i === active;
            const zoomIndex = slide.zoom ? images.indexOf(slide.zoom) : -1;
            return (
              <li
                key={slide.id}
                data-active={on ? "" : undefined}
                aria-current={on ? "true" : undefined}
                // The first values match the first paint, before anything is measured.
                style={{ "--w": slide.width, "--d": Math.min(i, 2), "--side": 1 } as CSSProperties}
                className="w-[var(--w)] shrink-0 snap-center first:ms-[calc(50%-var(--w)/2)] last:me-[calc(50%-var(--w)/2)]"
              >
                <div className="carousel-slide group relative">
                  {slide.content}
                  {(!on || slide.zoom) && (
                    <button
                      type="button"
                      aria-label={on ? fill(labels.enlarge, i + 1, total) : fill(labels.goTo, i + 1, total)}
                      onClick={() => {
                        if (dragged.current) return;
                        if (on && zoomIndex >= 0) setZoomed(zoomIndex);
                        else goTo(i);
                      }}
                      // The whole list already takes the arrow keys, so only the middle slide needs a Tab stop.
                      tabIndex={on ? 0 : -1}
                      className={cn("absolute inset-0 rounded-[2rem]", on ? "cursor-zoom-in" : "cursor-pointer")}
                    >
                      {on && (
                        <span
                          aria-hidden
                          className="absolute bottom-4 right-4 grid size-9 place-items-center rounded-full bg-black/70 text-white opacity-0 transition-[opacity,scale] duration-[var(--duration-base)] group-hover:opacity-100 group-focus-within:opacity-100 [scale:0.8] group-hover:[scale:1] group-focus-within:[scale:1] pointer-coarse:opacity-100 pointer-coarse:[scale:1]"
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
            <button type="button" className={button} aria-label={labels.previous} aria-disabled={active === 0} onClick={() => step(-1)}>
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <ul className="flex items-center">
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
            <button type="button" className={button} aria-label={labels.next} aria-disabled={active === total - 1} onClick={() => step(1)}>
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
        )}
        {total > 1 && (
          <p className="mt-2 text-center font-mono text-[0.8125rem] font-medium text-muted" data-noread="">
            <span className="tabular-nums" aria-live="polite">
              {active + 1} / {total}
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
          setZoomed(null);
          if (slide >= 0) goTo(slide);
        }}
        locale={locale}
        focusTarget={() => list.current}
        labels={{ title: label, close: labels.close, previous: labels.previous, next: labels.next }}
      />
    </>
  );
}

/** The slide closest to the middle right now. */
function nearestIndex(el: HTMLElement): number {
  const middle = el.scrollLeft + el.clientWidth / 2;
  const distances = (Array.from(el.children) as HTMLElement[]).map((item) => Math.abs(item.offsetLeft + item.offsetWidth / 2 - middle));
  return distances.indexOf(Math.min(...distances));
}
