"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Expand } from "lucide-react";
import type { Locale, MediaRef } from "@/lib/validation/content";
import { cn } from "@/lib/utils";
import { Lightbox } from "./lightbox";
import type { CarouselLabels, Slide } from "./carousel";

const fill = (template: string, n: number, total: number) => template.replace("{number}", String(n)).replace("{total}", String(total));

/**
 * Every screenshot on show at once, all sharp, side by side: one column on a phone, two on a
 * tablet, then three, or four on a wide screen when there are four or more. For iPad apps,
 * whose wide screens are easy to compare next to each other. Any screenshot opens enlarged, and can be zoomed into there.
 *
 * Each cell is a size container, so the device inside it (which sizes its border and corners
 * from --w) is exactly as wide as its column.
 */
export function PreviewGrid({
  heading,
  label,
  slides,
  labels,
  locale,
  columns = "tablet",
}: {
  heading: ReactNode;
  label: string;
  slides: Slide[];
  labels: CarouselLabels;
  locale: Locale;
  /** "tablet": up to four per row (iPad). "wide": every browser window in one row, opened large to read. */
  columns?: "tablet" | "wide";
}) {
  const [zoomed, setZoomed] = useState<number | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const returnTo = useRef(0);
  const images = slides.flatMap((s) => (s.zoom ? [s.zoom] : []));
  const total = slides.length;
  const wide = total >= 4;

  return (
    <>
      <div className="container-page">{heading}</div>
      <div className="container-page">
        <ul
          ref={list}
          aria-label={label}
          className={cn(
            "mt-6 grid items-start gap-x-5 gap-y-8",
            columns === "wide" ? total > 1 && "md:[grid-template-columns:repeat(var(--count),minmax(0,1fr))]" : ["sm:grid-cols-2", total >= 3 && "lg:grid-cols-3", wide && "xl:grid-cols-4"],
          )}
          style={{ "--count": total } as CSSProperties}
        >
          {slides.map((slide, i) => {
            const zoomIndex = slide.zoom ? images.indexOf(slide.zoom as MediaRef) : -1;
            return (
              <li key={slide.id} className="@container" style={{ "--w": "100cqw", "--d": 0 } as CSSProperties}>
                <div
                  className={cn("preview-lift group relative", zoomIndex >= 0 && "cursor-zoom-in")}
                  // Anywhere on the preview opens it, also on a long capture that scrolls (its button lets scrolling through).
                  onClick={(e) => {
                    if (zoomIndex < 0 || (e.target as HTMLElement).closest("button")) return;
                    returnTo.current = i;
                    setZoomed(zoomIndex);
                  }}
                >
                  {slide.content}
                  {zoomIndex >= 0 && (
                    <button
                      type="button"
                      aria-label={fill(labels.enlarge, i + 1, total)}
                      onClick={() => {
                        returnTo.current = i;
                        setZoomed(zoomIndex);
                      }}
                      className={cn("absolute inset-0 cursor-zoom-in rounded-[1.25rem]", slide.scrolls && "pointer-events-none")}
                    >
                      <span
                        aria-hidden
                        className="pointer-events-auto absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-black/70 text-white opacity-0 transition-[opacity,scale] duration-[var(--duration-base)] [scale:0.8] group-hover:opacity-100 group-hover:[scale:1] group-focus-within:opacity-100 group-focus-within:[scale:1] pointer-coarse:opacity-100 pointer-coarse:[scale:1]"
                      >
                        <Expand className="size-4" />
                      </span>
                    </button>
                  )}
                </div>
                {slide.caption && <p className="mt-3 text-balance text-center text-[0.9375rem] leading-snug text-muted">{slide.caption}</p>}
              </li>
            );
          })}
        </ul>
      </div>

      <Lightbox
        images={images}
        index={zoomed}
        onIndexChange={setZoomed}
        onClose={() => {
          const slide = slides.findIndex((s) => s.zoom && s.zoom === images[zoomed ?? 0]);
          if (slide >= 0) returnTo.current = slide;
          setZoomed(null);
        }}
        locale={locale}
        // Back to the picture last shown, so reading carries on from there.
        focusTarget={() => list.current?.children[returnTo.current]?.querySelector("button") ?? list.current}
        labels={{ title: label, close: labels.close, previous: labels.previous, next: labels.next, zoomIn: labels.zoomIn, zoomOut: labels.zoomOut }}
      />
    </>
  );
}
