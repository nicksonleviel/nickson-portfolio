"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type WheelEvent } from "react";

/** Never more than this, or the screen's width when that is more. */
const MAX = 5;
/** The first click zooms this far, unless filling the screen's width takes more. */
const STEP = 2.5;
/** Movement under this many pixels is a click, not a drag. */
const SLOP = 6;

type View = { scale: number; x: number; y: number };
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
  labels: { zoomIn: string; zoomOut: string };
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

  /** Keeps the picture's edges from leaving the screen's edges when it is larger than the screen, and centred when smaller. */
  const clamp = (v: View): View => {
    const s = sizes();
    const scale = Math.min(Math.max(MAX, widthFill() * 1.5), Math.max(1, v.scale));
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
    // A mouse click toggles. A tap needs a double tap, so a single one still swipes as before.
    const double = e.timeStamp - lastTap.current < 320;
    lastTap.current = e.timeStamp;
    if (e.pointerType !== "mouse" && !double) return;
    lastTap.current = 0;
    if (zoomed) return setView(FIT);
    const fill = widthFill();
    // Filling the width is the useful first step for a tall capture; anything else gets the usual zoom.
    const target = fill > 1.3 ? fill : STEP;
    const next = zoomAt(view, target, e.clientX, e.clientY);
    setView(fill > 1.3 ? clamp({ ...next, x: 0 }) : next);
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

  return (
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
          // A drag follows the hand at once. A click, a key or the wheel eases into place.
          transition: moving || wheeling ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
