import Image from "next/image";
import type { Locale, MediaRef } from "@/lib/validation/content";
import { loc } from "@/lib/i18n/localize";
import { cn } from "@/lib/utils";

/**
 * Renders an image reference. Phase 4 swaps the delivery URL for Cloudinary
 * transformations; callers do not change. Remote https images go through
 * next/image, prototype data URLs render unoptimized.
 */
export function MediaImage({
  media,
  locale,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  className,
  priority = false,
}: {
  media: MediaRef;
  locale: Locale;
  sizes?: string;
  className?: string;
  priority?: boolean;
}) {
  const alt = loc(media.alt, locale);
  const width = media.width ?? 1600;
  const height = media.height ?? 1000;
  const isData = media.url.startsWith("data:");

  return (
    <Image
      src={media.url}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      priority={priority}
      loading={priority ? undefined : "lazy"}
      unoptimized={isData}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}

/**
 * Intentional empty state for a missing thumbnail: a quiet technical pattern,
 * never a stock image.
 */
export function MediaPlaceholder({ className, label }: { className?: string; label?: string }) {
  return (
    <div
      role="img"
      aria-label={label ?? ""}
      aria-hidden={label ? undefined : true}
      className={cn("relative h-full w-full overflow-hidden bg-surface", className)}
    >
      <svg className="absolute inset-0 h-full w-full text-border-strong" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden>
        <defs>
          <pattern id="ph-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" stroke="currentColor" strokeOpacity="0.28" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="320" height="200" fill="url(#ph-grid)" />
        <path d="M40 150 L110 90 L170 120 L250 50" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1" />
        {[
          [40, 150],
          [110, 90],
          [170, 120],
          [250, 50],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" className="fill-surface stroke-accent" strokeWidth="1.25" />
        ))}
      </svg>
    </div>
  );
}
