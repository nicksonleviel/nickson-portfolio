"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { MediaRef } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { thumbUrl } from "@/lib/cloudinary/urls";
import { acceptFor, uploadMedia } from "@/features/media/upload-media";
import { useUploadMode } from "@/features/media/upload-mode";
import { kindOf } from "@/features/media/upload-client";
import { AltTextButton } from "./alt-text-button";

/** Plain <img> on purpose: admin previews show uploaded data URLs and Cloudinary thumbnails. */
function Thumb({ media, className }: { media: MediaRef; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={thumbUrl(media.url, media.type)} alt={media.alt.en} className={cn("h-full w-full object-cover", className)} />;
}

type Busy = { name: string; progress: number; cancel?: AbortController };

/**
 * Chooses an image or video: from the library, or by uploading (or dropping) a file right
 * here. An upload is added to the library and used straight away.
 */
export function MediaPicker({
  assets,
  value,
  onChange,
  onAdd,
  max = 1,
  label = "Choose image",
  compact = false,
  kind = "image",
}: {
  assets: MediaAsset[];
  value: MediaRef | null;
  onChange: (v: MediaRef | null) => void;
  /** For a list: several files can be uploaded at once, and arrive here together. */
  onAdd?: (added: MediaRef[]) => void;
  /** How many more the list can take. */
  max?: number;
  label?: string;
  compact?: boolean;
  kind?: "image" | "video";
}) {
  const router = useRouter();
  const mode = useUploadMode();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState<Busy | null>(null);
  const items = assets.filter((a) => a.ref.type === kind);
  const noun = kind === "video" ? "video" : "image";
  // "Choose thumbnail" and "Add screenshot" name what is being uploaded.
  const what = label.replace(/^(choose|add)\s+/i, "") || noun;
  // Videos are kept only by Cloudinary.
  const canUpload = mode === "cloudinary" || (mode === "prototype" && kind === "image");

  // An upload takes a while. What the form passes in by the time it ends is what must be used.
  const latest = useRef({ onChange, onAdd });
  const mounted = useRef(true);
  useEffect(() => {
    latest.current = { onChange, onAdd };
  });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function upload(list: FileList) {
    if (busy || !canUpload) return;
    const room = onAdd ? max : 1;
    const files = Array.from(list);
    if (onAdd && files.length > room) toast.error(`Only ${room} more can be added. The rest were not uploaded.`);
    const added: MediaRef[] = [];
    for (const file of files.slice(0, room)) {
      const found = mode === "cloudinary" ? kindOf(file) : file.type.split("/")[0];
      if (found !== kind) {
        toast.error(`${file.name}: choose ${kind === "video" ? "a video" : "an image"} file.`);
        continue;
      }
      setBusy({ name: file.name, progress: 0 });
      try {
        added.push(await uploadMedia(file, mode, (s) => setBusy({ name: file.name, progress: s.progress, cancel: s.cancellable })));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Upload failed.";
        if (message !== "Upload cancelled.") toast.error(`${file.name}: ${message}`);
      }
    }
    setBusy(null);
    if (added.length === 0) return;
    router.refresh(); // The library lists them now.
    if (!mounted.current) return void toast.success("Uploaded to the media library.");
    if (latest.current.onAdd) latest.current.onAdd(added);
    else latest.current.onChange(added[0]);
    toast.success(added.length === 1 ? "Uploaded and added" : `${added.length} files uploaded and added`);
  }

  const choose = () => {
    setOpen(false);
    input.current?.click();
  };

  return (
    <div
      className={cn("flex items-center gap-3 rounded-md outline-offset-4", dragging && "outline-dashed outline-2 outline-accent")}
      onDragOver={(e) => {
        if (!canUpload || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        setDragging(false);
        if (!canUpload || e.dataTransfer.files.length === 0) return;
        e.preventDefault();
        void upload(e.dataTransfer.files);
      }}
    >
      <div
        className={cn(
          "grid shrink-0 place-items-center overflow-hidden rounded-md border border-border-strong bg-background",
          compact ? "size-14" : "h-20 w-32",
        )}
      >
        {value ? <Thumb media={value} /> : <ImageIcon className="size-5 text-muted" aria-hidden />}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" disabled={!!busy} onClick={() => setOpen(true)}>
            {value ? "Change" : label}
          </Button>
          {canUpload && (
            <Button variant="secondary" size="sm" disabled={!!busy} aria-label={`Upload ${what}`} onClick={choose}>
              <Upload />
              Upload
            </Button>
          )}
          {value?.type === "image" && <AltTextButton media={value} name={what} onChange={(next) => onChange(next)} />}
          {value && (
            <Button variant="ghost" size="sm" disabled={!!busy} onClick={() => onChange(null)}>
              <Trash2 />
              Remove
            </Button>
          )}
        </div>
        <p role="status" className="text-xs text-muted">
          {busy && (
            <span className="mt-1.5 flex items-center gap-2">
              <span className="truncate">
                Uploading {busy.name} {Math.round(busy.progress)}%
              </span>
              {busy.cancel && (
                <button type="button" onClick={() => busy.cancel?.abort()} className="shrink-0 text-foreground underline underline-offset-2">
                  Cancel
                </button>
              )}
            </span>
          )}
        </p>
      </div>
      {canUpload && (
        <input
          ref={input}
          type="file"
          accept={acceptFor(mode, kind)}
          multiple={!!onAdd && max > 1}
          className="hidden"
          data-testid={`upload-input-${what}`}
          onChange={(e) => {
            if (e.target.files?.length) void upload(e.target.files);
            e.target.value = "";
          }}
        />
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Media library" description={`Select ${kind === "video" ? "a video" : "an image"} from your library${canUpload ? ", or upload a new one" : ""}.`} className="max-w-2xl">
          {canUpload ? (
            <Button variant="secondary" size="sm" className="mb-4" onClick={choose}>
              <Upload />
              Upload from this device
            </Button>
          ) : (
            <p className="mb-4 text-xs text-muted">{kind === "video" && mode === "prototype" ? "Video uploads need Cloudinary." : "Uploads need Cloudinary. Add the Cloudinary variables to .env.local."}</p>
          )}
          {items.length === 0 ? (
            <div className="rounded-md border border-dashed border-border-strong p-8 text-center">
              <p className="text-sm text-muted">No {noun}s uploaded yet.</p>
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {items.map((a) => (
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
