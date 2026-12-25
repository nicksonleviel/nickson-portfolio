"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode, type WheelEvent } from "react";

const MAX = 5;
/** The first click or double tap zooms this far, centred on the spot. */
const STEP = 2.5;
/** Movement under this many pixels is a click, not a drag. */
const SLOP = 6;

type View = { scale: number; x: number; y: number };
const FIT: View = { scale: 1, x: 0, y: 0 };

/**
 * A picture that can be looked at closely. A click (or a double tap) zooms in on the spot, a
 * second click zooms back out. While zoomed, dragging moves around the picture. The wheel and a
 * two-finger pinch zoom smoothly around the pointer. The keyboard has + / - and 0.
 *
 * `onZoomChange` tells the viewer when it is zoomed, so a swipe pans instead of changing picture.
 */
export function Zoomable({ children, onZoomChange, labels }: { children: ReactNode; onZoomChange?: (zoomed: boolean) => void; labels: { zoomIn: string; zoomOut: string } }) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(FIT);
  const [moving, setMoving] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ start: View; x: number; y: number; distance: number; moved: boolean } | null>(null);
  const lastTap = useRef(0);

  const zoomed = view.scale > 1.01;
  useEffect(() => onZoomChange?.(zoomed), [zoomed, onZoomChange]);

  /** Keeps the picture covering its box: it cannot be dragged off into empty space. */
  const clamp = (v: View): View => {
    const el = box.current;
    const scale = Math.min(MAX, Math.max(1, v.scale));
    if (!el || scale === 1) return FIT;
    const maxX = (el.clientWidth * (scale - 1)) / 2;
    const maxY = (el.clientHeight * (scale - 1)) / 2;
    return { scale, x: Math.min(maxX, Math.max(-maxX, v.x)), y: Math.min(maxY, Math.max(-maxY, v.y)) };
  };

  /** Zoom to `scale`, keeping the picture point under (cx, cy) where it is on screen. */
  const zoomAt = (from: View, scale: number, cx: number, cy: number): View => {
    const el = box.current;
    if (!el) return from;
    const r = el.getBoundingClientRect();
    // The point relative to the box's centre, in screen pixels.
    const px = cx - (r.left + r.width / 2);
    const py = cy - (r.top + r.height / 2);
    const k = scale / from.scale;
    return clamp({ scale, x: px - (px - from.x) * k, y: py - (py - from.y) * k });
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [a, b] = [...pointers.current.values()];
    gesture.current = { start: view, x: e.clientX, y: e.clientY, distance: b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, moved: false };
    if (b) gesture.current.moved = true;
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
      // Pinch: the distance between the fingers sets the scale, around their midpoint.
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
    // A click with the mouse toggles. A tap needs a double tap, so a single one still swipes and closes as before.
    const now = e.timeStamp;
    const double = now - lastTap.current < 320;
    lastTap.current = now;
    if (e.pointerType === "mouse" || double) {
      lastTap.current = 0;
      setView(zoomed ? FIT : zoomAt(view, STEP, e.clientX, e.clientY));
    }
  };

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    // A trackpad pinch arrives as a wheel event with ctrlKey. A plain wheel zooms too: the viewer does not scroll.
    const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0025));
    setView((v) => zoomAt(v, v.scale * factor, e.clientX, e.clientY));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
    if (e.key === "+" || e.key === "=") setView((v) => zoomAt(v, v.scale * 1.5, cx, cy));
    else if (e.key === "-" || e.key === "_") setView((v) => zoomAt(v, v.scale / 1.5, cx, cy));
    else if (e.key === "0") setView(FIT);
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
      className={`relative size-full overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring ${zoomed ? (moving ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"} touch-none`}
    >
      <div
        className="size-full origin-center will-change-transform"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          // A drag follows the hand at once. A click or a key eases into place.
          transition: moving ? "none" : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
