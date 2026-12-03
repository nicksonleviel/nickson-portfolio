"use client";

import Link from "next/link";
import { useState } from "react";
import { ImageIcon, Trash2 } from "lucide-react";
import type { MediaRef } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { thumbUrl } from "@/lib/cloudinary/urls";

/** Plain <img> on purpose: admin previews show uploaded data URLs and Cloudinary thumbnails. */
function Thumb({ media, className }: { media: MediaRef; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumbUrl(media.url, media.type)} alt={media.alt.en} className={cn("h-full w-full object-cover", className)} />;
}

export function MediaPicker({
  assets,
  value,
  onChange,
  label = "Choose image",
  compact = false,
  kind = "image",
}: {
  assets: MediaAsset[];
  value: MediaRef | null;
  onChange: (v: MediaRef | null) => void;
  label?: string;
  compact?: boolean;
  kind?: "image" | "video";
}) {
  const [open, setOpen] = useState(false);
  const images = assets.filter((a) => a.ref.type === kind);

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          "grid shrink-0 place-items-center overflow-hidden rounded-md border border-border-strong bg-background",
          compact ? "size-14" : "h-20 w-32",
        )}
      >
        {value ? <Thumb media={value} /> : <ImageIcon className="size-5 text-muted" aria-hidden />}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          {value ? "Change" : label}
        </Button>
        {value && (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            <Trash2 />
            Remove
          </Button>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Media library" description={`Select ${kind === "video" ? "a video" : "an image"} from your library.`} className="max-w-2xl">
          {images.length === 0 ? (
            <div className="rounded-md border border-dashed border-border-strong p-8 text-center">
              <p className="text-sm text-muted">No {kind === "video" ? "videos" : "images"} uploaded yet.</p>
              <Button asChild variant="secondary" size="sm" className="mt-4">
                <Link href="/admin/media">Open media library</Link>
              </Button>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(a.ref);
                      setOpen(false);
                    }}
                    className={cn(
                      "group block w-full overflow-hidden rounded-md border text-left transition-colors hover:border-accent",
                      value?.id === a.id ? "border-accent" : "border-border",
                    )}
                  >
                    <span className="block aspect-[4/3] bg-background">
                      <Thumb media={a.ref} />
                    </span>
                    <span className="block truncate px-2.5 py-2 text-xs text-muted">{a.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
