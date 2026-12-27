"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type WheelEvent } from "react";
import { Minus, Plus } from "lucide-react";

/** Never more than this, or the screen's width when that is more. */
const MAX = 5;
/** Each click, + key or + button zooms by this much: 100%, 150%, 225%, ... */
const STEP = 1.5;
/** Movement under this many pixels is a click, not a drag. */
const SLOP = 6;

type View = { scale: number; x: number; y: number };
export type ZoomLabels = { zoomIn: string; zoomOut: string; zoomInStep: string; zoomOutStep: string; amount: string; fit: string };
const FIT: View = { scale: 1, x: 0, y: 0 };

/**
 * A picture to look at closely, in an area as large as the whole window. The picture sits in it at
 * its fitted size (the element marked `data-zoom-fit`); zooming lets it grow past that, up to and
 * beyond the screen's edges, so a website capture can be read at the full width of the screen.
 *
 * - Click or double tap: zoom in on that spot. For a tall capture the first zoom fills the screen's
 *   width. Click again to zoom back out.
 * - Drag (or one finger, zoomed in): move around. Two fingers or a trackpad pinch: zoom.
 * - Wheel: zooms while fitted; once zoomed in, it scrolls, as on a long page.
 * - Keys: + and - zoom, 0 fits again.
 * - A click beside the fitted picture calls `onOutsideClick` (the viewer closes).
 */
export function Zoomable({
  children,
  onZoomChange,
  onOutsideClick,
  labels,
}: {
  children: ReactNode;
  onZoomChange?: (zoomed: boolean) => void;
  onOutsideClick?: () => void;
  labels: ZoomLabels;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(FIT);
  const [moving, setMoving] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ start: View; x: number; y: number; distance: number; moved: boolean } | null>(null);
  const lastTap = useRef(0);
  // The wheel follows at once, like scrolling a page, then the easing comes back.
  const [wheeling, setWheeling] = useState(false);
  const wheelTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(wheelTimer.current), []);
  // The slider's top end depends on the picture and the window, so it is measured, and again when either changes size.
  const [most, setMost] = useState(MAX);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const fit = el.querySelector<HTMLElement>("[data-zoom-fit]");
      setMost(Math.max(MAX, (el.clientWidth / (fit?.offsetWidth || el.clientWidth)) * 1.5));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    const fit = el.querySelector("[data-zoom-fit]");
    if (fit) observer.observe(fit);
    measure();
    return () => observer.disconnect();
  }, []);

  const zoomed = view.scale > 1.01;
  useEffect(() => onZoomChange?.(zoomed), [zoomed, onZoomChange]);

  /** The area's size and the fitted picture's size, both unscaled. */
  const sizes = () => {
    const el = box.current;
    const fit = el?.querySelector<HTMLElement>("[data-zoom-fit]");
    if (!el) return null;
    return { boxW: el.clientWidth, boxH: el.clientHeight, fitW: fit?.offsetWidth || el.clientWidth, fitH: fit?.offsetHeight || el.clientHeight };
  };
  /** How far the picture must grow to be as wide as the screen. */
  const widthFill = () => {
    const s = sizes();
    return s ? s.boxW / s.fitW : 1;
  };

  /** The most zoom on offer: 5x, or one and a half times the screen's width for a narrow capture. */
  const maxScale = () => Math.max(MAX, widthFill() * 1.5);

  /** Keeps the picture's edges from leaving the screen's edges when it is larger than the screen, and centred when smaller. */
  const clamp = (v: View): View => {
    const s = sizes();
    const scale = Math.min(maxScale(), Math.max(1, v.scale));
    if (!s || scale <= 1.001) return FIT;
    const maxX = Math.max(0, (s.fitW * scale - s.boxW) / 2);
    const maxY = Math.max(0, (s.fitH * scale - s.boxH) / 2);
    return { scale, x: Math.min(maxX, Math.max(-maxX, v.x)), y: Math.min(maxY, Math.max(-maxY, v.y)) };
  };

  /** Zoom to `scale`, keeping the picture point under (cx, cy) where it is on screen. */
  const zoomAt = (from: View, scale: number, cx: number, cy: number): View => {
    const el = box.current;
    if (!el) return from;
    const r = el.getBoundingClientRect();
    const px = cx - (r.left + r.width / 2);
    const py = cy - (r.top + r.height / 2);
    const k = scale / from.scale;
    return clamp({ scale, x: px - (px - from.x) * k, y: py - (py - from.y) * k });
  };

  /** True when (x, y) is beside the fitted picture, on the empty part of the screen. */
  const outside = (x: number, y: number) => {
    const fit = box.current?.querySelector<HTMLElement>("[data-zoom-fit]");
    if (!fit) return false;
    const r = fit.getBoundingClientRect();
    return x < r.left || x > r.right || y < r.top || y > r.bottom;
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [a, b] = [...pointers.current.values()];
    gesture.current = { start: view, x: e.clientX, y: e.clientY, distance: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, moved: !!b };
    setMoving(true);
    // While zoomed, the pointer belongs to the picture: the viewer must not read it as a swipe.
    if (zoomed || b) e.stopPropagation();
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const points = [...pointers.current.values()];
    if (points.length === 2) {
      const [a, b] = points;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (g.distance > 0) setView(zoomAt(g.start, g.start.scale * (distance / g.distance), (a.x + b.x) / 2, (a.y + b.y) / 2));
      e.stopPropagation();
      return;
    }
    const dx = e.clientX - g.x;
    const dy = e.clientY - g.y;
    if (!g.moved && Math.hypot(dx, dy) > SLOP) g.moved = true;
    if (g.moved && g.start.scale > 1) {
      setView(clamp({ ...g.start, x: g.start.x + dx, y: g.start.y + dy }));
      e.stopPropagation();
    }
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size > 0) {
      // One finger of a pinch is still down: carry on from here as a drag.
      const [rest] = [...pointers.current.values()];
      gesture.current = { start: view, x: rest.x, y: rest.y, distance: 0, moved: true };
      e.stopPropagation();
      return;
    }
    gesture.current = null;
    setMoving(false);
    if (!g) return;
    if (zoomed) e.stopPropagation();
    if (g.moved) return;
    // Beside the picture and not zoomed in: that is a click on the backdrop.
    if (!zoomed && outside(e.clientX, e.clientY)) {
      onOutsideClick?.();
      return;
    }
    // A mouse click zooms one step in, at the spot. A tap needs a double tap, so a single one still swipes.
    const double = e.timeStamp - lastTap.current < 320;
    lastTap.current = e.timeStamp;
    if (e.pointerType !== "mouse" && !double) return;
    lastTap.current = 0;
    // Already as large as it goes: back to fitted. Alt or Shift click goes one step out.
    if (e.altKey || e.shiftKey) return setView((v) => zoomAt(v, v.scale / STEP, e.clientX, e.clientY));
    if (view.scale >= maxScale() - 0.01) return setView(FIT);
    setView(zoomAt(view, Math.min(maxScale(), view.scale * STEP), e.clientX, e.clientY));
  };
  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    setWheeling(true);
    window.clearTimeout(wheelTimer.current);
    wheelTimer.current = window.setTimeout(() => setWheeling(false), 160);
    // A trackpad pinch arrives as a wheel event with ctrlKey: always a zoom.
    if (e.ctrlKey || !zoomed) {
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
      setView((v) => zoomAt(v, v.scale * factor, e.clientX, e.clientY));
      return;
    }
    // Zoomed in: the wheel moves around the picture like a page.
    setView((v) => clamp({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
    if (e.key === "+" || e.key === "=") setView((v) => zoomAt(v, v.scale * 1.5, cx, cy));
    else if (e.key === "-" || e.key === "_") setView((v) => zoomAt(v, v.scale / 1.5, cx, cy));
    else if (e.key === "0") setView(FIT);
    else if (zoomed && (e.key === "ArrowUp" || e.key === "ArrowDown")) setView((v) => clamp({ ...v, y: v.y + (e.key === "ArrowUp" ? 80 : -80) }));
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  /** Zoom around the middle of the screen: for the slider and the buttons, which have no point of their own. */
  const zoomCentre = (scale: number, smooth: boolean) => {
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!smooth) {
      setWheeling(true);
      window.clearTimeout(wheelTimer.current);
      wheelTimer.current = window.setTimeout(() => setWheeling(false), 160);
    }
    setView((v) => zoomAt(v, scale, r.left + r.width / 2, r.top + r.height / 2));
  };
  const percent = Math.round(view.scale * 100);
  const tool =
    "press grid size-9 shrink-0 place-items-center rounded-full text-foreground hover:bg-[var(--glass-fill-hover)] disabled:cursor-default disabled:opacity-35";

  return (
    <div className="relative size-full">
      <div
        ref={box}
        role="group"
        tabIndex={0}
        aria-label={zoomed ? labels.zoomOut : labels.zoomIn}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        onDragStart={(e) => e.preventDefault()}
        className={`relative size-full touch-none overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${zoomed ? (moving ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"}`}
      >
        <div
          className="size-full origin-center will-change-transform"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            // A drag, the wheel and the slider follow at once. A click, a key or a button eases into place.
            transition: moving || wheeling ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {children}
        </div>
      </div>

      {/* Zoom controls: a slider for any amount, steps either side, and a way back to fitted. Outside the drag area, so using them never pans. */}
      <div
        data-zoom-tools=""
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        className="glass-strong absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--glass-border)] p-1"
      >
        <button type="button" className={tool} aria-label={labels.zoomOutStep} disabled={!zoomed} onClick={() => zoomCentre(view.scale / STEP, true)}>
          <Minus aria-hidden className="size-4" />
        </button>
        <input
          type="range"
          aria-label={labels.amount}
          min={1}
          max={most}
          step={0.01}
          value={view.scale}
          onChange={(e) => zoomCentre(Number(e.target.value), false)}
          className="zoom-slider w-28 sm:w-40"
        />
        <button type="button" className={tool} aria-label={labels.zoomInStep} disabled={view.scale >= most - 0.01} onClick={() => zoomCentre(Math.min(most, view.scale * STEP), true)}>
          <Plus aria-hidden className="size-4" />
        </button>
        <span aria-live="polite" className="min-w-12 text-center font-mono text-[0.8125rem] font-medium tabular-nums text-foreground">
          {percent}%
        </span>
        <button
          type="button"
          className="press h-9 shrink-0 rounded-full px-3 text-[0.8125rem] font-medium text-foreground hover:bg-[var(--glass-fill-hover)] disabled:cursor-default disabled:opacity-35"
          disabled={!zoomed}
          onClick={() => setView(FIT)}
        >
          {labels.fit}
        </button>
      </div>
    </div>
  );
}
