"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { Locale, MediaRef } from "@/lib/validation/content";
import { MediaImage } from "@/components/shared/media-image";
import { Zoomable, type ZoomLabels } from "./zoomable";

/** English, for viewers that pass no zoom labels of their own (the certificates). */
const ZOOM_DEFAULTS: ZoomLabels = { zoomIn: "Click to zoom in", zoomOut: "Click to zoom in further, drag to move around", zoomInStep: "Zoom in", zoomOutStep: "Zoom out", amount: "Zoom", fit: "Fit" };

export type LightboxLabels = { title: string; close: string; previous: string; next: string; zoom?: Partial<ZoomLabels> };

/**
 * A picture shown as large as the window allows. Escape or a click beside the picture closes it,
 * the arrow keys, the two buttons and a swipe move between pictures. Focus returns where it was.
 */
export function Lightbox({
  images,
  index,
  onIndexChange,
  onClose,
  locale,
  labels,
  focusTarget,
}: {
  images: MediaRef[];
  /** The picture on show, or null when closed. */
  index: number | null;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  locale: Locale;
  labels: LightboxLabels;
  /** Where focus goes on closing. Without it, back to whatever opened the viewer. */
  focusTarget?: () => HTMLElement | null;
}) {
  const from = useRef<number | null>(null);
  // While zoomed in, dragging moves around the picture instead of changing it.
  const [zoomed, setZoomed] = useState(false);
  const onZoomChange = useCallback((z: boolean) => setZoomed(z), []);
  const opener = useRef<HTMLElement | null>(null);
  const image = index === null ? null : images[index];
  const many = images.length > 1;
  const step = (by: number) => {
    if (index !== null && many) onIndexChange((index + by + images.length) % images.length);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (zoomed && (e.key === "ArrowLeft" || e.key === "ArrowRight")) return;
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else return;
    e.preventDefault();
  };
  const onPointerUp = (e: PointerEvent) => {
    if (from.current === null || zoomed) {
      from.current = null;
      return;
    }
    const moved = e.clientX - from.current;
    from.current = null;
    if (Math.abs(moved) > 48) step(moved > 0 ? -1 : 1);
  };

  const button =
    "press grid size-11 place-items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill-solid)] text-foreground hover:border-accent";

  return (
    <DialogPrimitive.Root open={!!image} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-background/85 backdrop-blur-md data-[state=open]:animate-[fade-in_var(--duration-base)_var(--ease-out)]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onKeyDown={onKeyDown}
          // There is no Dialog.Trigger, so the way back is remembered here.
          onOpenAutoFocus={() => (opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null)}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            (focusTarget?.() ?? opener.current)?.focus({ preventScroll: true });
          }}
          // The content fills the window, so a click beside the picture is a click on it, not "outside".
          onClick={(e) => e.target === e.currentTarget && onClose()}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 p-4 outline-none"
          data-noread=""
        >
          <DialogPrimitive.Title className="sr-only">{labels.title}</DialogPrimitive.Title>
          {image && (
            <div
              key={image.id}
              // The zoom area is the whole window, so a zoomed picture can grow past its own box to the screen's edges.
              className="lightbox-image -mx-4 min-h-0 w-screen flex-1 touch-none select-none"
              onPointerDown={(e) => (from.current = e.clientX)}
              onPointerUp={onPointerUp}
              onDragStart={(e) => e.preventDefault()}
            >
              <Zoomable
                onZoomChange={onZoomChange}
                onOutsideClick={onClose}
                labels={{ ...ZOOM_DEFAULTS, ...labels.zoom }}
              >
                <div className="grid size-full place-items-center">
                  {/* Sized from the window, not the file: a small picture or an SVG would otherwise open tiny or not at all. */}
                  <div data-zoom-fit="" style={{ width: `min(92vw, calc(78dvh * ${(image.width ?? 1600) / (image.height ?? 1000)}))`, aspectRatio: `${image.width ?? 1600} / ${image.height ?? 1000}` }}>
                    <MediaImage media={image} locale={locale} sizes="100vw" priority className="pointer-events-none rounded-xl object-contain" />
                  </div>
                </div>
              </Zoomable>
            </div>
          )}
          {many && index !== null && (
            <div className="flex items-center gap-4">
              <button type="button" className={button} aria-label={labels.previous} onClick={() => step(-1)}>
                <ChevronLeft aria-hidden className="size-5" />
              </button>
              <p aria-live="polite" className="min-w-16 text-center font-mono text-sm font-medium tabular-nums text-foreground">
                {index + 1} / {images.length}
              </p>
              <button type="button" className={button} aria-label={labels.next} onClick={() => step(1)}>
                <ChevronRight aria-hidden className="size-5" />
              </button>
            </div>
          )}
          <DialogPrimitive.Close className={`${button} absolute right-4 top-4`} aria-label={labels.close}>
            <X aria-hidden className="size-5" />
          </DialogPrimitive.Close>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
