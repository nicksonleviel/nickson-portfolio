"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { cn, formatBytes } from "@/lib/utils";
import { thumbUrl, imageSrc, videoPoster, videoSrc } from "@/lib/cloudinary/urls";
import type { UploadMode } from "@/lib/cloudinary/kinds";
import type { MediaUsage } from "@/services/media";
import type { MediaAsset } from "@/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input } from "@/components/ui/field";
import { LocalizedInput } from "@/components/admin/localized-field";
import { EmptyAdminState } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { deleteMediaAction, registerMediaAction, updateMediaAltAction, uploadMediaAction } from "./actions";
import { kindOf, uploadToCloudinary, validateFile } from "./upload-client";

const MAX = 3 * 1024 * 1024;
const OK_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const CLOUD_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov";

type Upload = {
  key: string;
  name: string;
  progress: number;
  status: "reading" | "uploading" | "saving" | "done" | "error";
  error?: string;
  abort?: AbortController;
};

function measure(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

function readWithProgress(file: File, onProgress: (p: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onprogress = (e) => e.lengthComputable && onProgress((e.loaded / e.total) * 100);
    r.onload = () => resolve();
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(file);
  });
}

export function MediaLibrary({ assets, usage, mode }: { assets: MediaAsset[]; usage: Record<string, MediaUsage>; mode: UploadMode }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const { run, pending } = useAdminAction();
  const [alt, setAlt] = useState<{ id: string; value: { en: string; id: string } } | null>(null);
  const [historyConfirm, setHistoryConfirm] = useState(false);

  const selected = assets.find((a) => a.id === selectedId) ?? null;
  const shown = assets.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()));
  const altValue = selected ? (alt?.id === selected.id ? alt.value : selected.ref.alt) : { en: "", id: "" };

  const patchUpload = (key: string, patch: Partial<Upload>) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  async function uploadPrototype(file: File, key: string, fail: (e: string) => void) {
    if (!OK_TYPES.includes(file.type)) return fail("Use a PNG, JPEG, WebP or GIF image.");
    if (file.size > MAX) return fail("Larger than 3 MB (prototype limit).");
    patchUpload(key, { status: "reading" });
    try {
      await readWithProgress(file, (p) => patchUpload(key, { progress: p * 0.6 }));
      const dims = await measure(file);
      patchUpload(key, { status: "uploading", progress: 70 });
      const fd = new FormData();
      fd.set("file", file);
      if (dims) {
        fd.set("width", String(dims.width));
        fd.set("height", String(dims.height));
      }
      const res = await uploadMediaAction(fd);
      if (!res.ok) return fail(res.error);
      patchUpload(key, { status: "done", progress: 100 });
      toast.success(`${file.name} uploaded`);
      router.refresh();
    } catch {
      fail("Upload failed.");
    }
  }

  async function uploadCloud(file: File, key: string, fail: (e: string) => void) {
    const kind = kindOf(file);
    if (!kind || kind === "pdf") return fail("Use an image (JPG, PNG, WebP, GIF, AVIF) or a video (MP4, WebM, MOV).");
    const invalid = validateFile(file, kind);
    if (invalid) return fail(invalid);
    const abort = new AbortController();
    patchUpload(key, { status: "uploading", abort });
    try {
      const uploaded = await uploadToCloudinary(file, kind, {
        signal: abort.signal,
        onProgress: (p) => patchUpload(key, { progress: p * 0.95 }),
      });
      patchUpload(key, { status: "saving", progress: 97, abort: undefined });
      const res = await registerMediaAction({ kind, publicId: uploaded.publicId, fileName: file.name });
      if (!res.ok) return fail(res.error);
      patchUpload(key, { status: "done", progress: 100 });
      toast.success(`${file.name} uploaded`);
      router.refresh();
    } catch (error) {
      fail(error instanceof Error ? error.message : "Upload failed.");
    }
  }

  async function handleFiles(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      const key = `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 6)}`;
      setUploads((list) => [...list, { key, name: file.name, progress: 0, status: "uploading" }]);
      const fail = (error: string) => {
        patchUpload(key, { status: "error", error, abort: undefined });
        if (error !== "Upload cancelled.") toast.error(`${file.name}: ${error}`);
      };
      if (mode === "unavailable") {
        fail("Uploads need Cloudinary. Add the Cloudinary variables to .env.local.");
        continue;
      }
      if (mode === "cloudinary") await uploadCloud(file, key, fail);
      else await uploadPrototype(file, key, fail);
    }
  }
  const u = selected ? usage[selected.id] : undefined;
  const blocked = !!u && (u.inDraft || u.inPublished);

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors duration-[var(--duration-base)]",
          dragging ? "border-accent bg-accent-soft" : "border-border-strong bg-surface",
        )}
      >
        <Upload className="size-6 text-muted" aria-hidden />
        <p className="mt-3 text-sm font-medium">Drop images or videos here, or choose files</p>
        <p className="mt-1 text-xs text-muted">
          {mode === "cloudinary"
            ? "Images (JPG, PNG, WebP, GIF, AVIF) up to 10 MB. Videos (MP4, WebM, MOV) up to 100 MB. Files go straight to Cloudinary."
            : mode === "prototype"
              ? "Prototype mode: PNG, JPEG, WebP or GIF up to 3 MB, kept in memory."
              : "Uploads are unavailable until the Cloudinary variables are set in .env.local."}
        </p>
        <Button className="mt-4" variant="secondary" size="sm" disabled={mode === "unavailable"} onClick={() => inputRef.current?.click()}>
          Choose files
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={mode === "cloudinary" ? CLOUD_ACCEPT : OK_TYPES.join(",")}
          multiple
          className="sr-only"
          aria-label="Upload images and videos"
          onChange={(e) => {
            if (e.target.files) void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {uploads.length > 0 && (
        <ul className="mt-4 space-y-2" aria-label="Uploads">
          {uploads.slice(-5).map((up) => (
            <li key={up.key} className="rounded-md border border-border bg-surface p-3">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  {up.status === "done" && <CheckCircle2 className="size-4 shrink-0 text-cool" aria-hidden />}
                  {up.status === "error" && <AlertTriangle className="size-4 shrink-0 text-accent-text" aria-hidden />}
                  <span className="truncate">{up.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 font-mono text-xs text-muted">
                  {up.status === "error" ? up.error : up.status === "done" ? "Done" : up.status === "saving" ? "Saving..." : `${Math.round(up.progress)}%`}
                  {up.abort && (
                    <button type="button" onClick={() => up.abort?.abort()} className="rounded-xs px-1.5 py-0.5 text-foreground underline underline-offset-2 hover:text-accent-text">
                      Cancel
                    </button>
                  )}
                </span>
              </div>
              {up.status !== "error" && (
                <div
                  role="progressbar"
                  aria-label={`Uploading ${up.name}`}
                  aria-valuenow={Math.round(up.progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-2 h-1 overflow-hidden rounded-full bg-elevated"
                >
                  <div className="h-full bg-accent transition-[width] duration-[var(--duration-base)]" style={{ width: `${up.progress}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input aria-label="Search media" placeholder="Search by file name" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
        </div>
        <p className="text-xs text-muted">{assets.length} asset(s)</p>
      </div>

      {assets.length === 0 ? (
        <EmptyAdminState title="No media yet" body="Uploaded images appear here and can be reused across the profile and projects." />
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">No assets match &ldquo;{query}&rdquo;.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedId(a.id);
                  setHistoryConfirm(false);
                }}
                className="group block w-full overflow-hidden rounded-lg border border-border bg-surface text-left transition-colors hover:border-border-strong"
              >
                <span className="block aspect-[4/3] overflow-hidden bg-background">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={thumbUrl(a.ref.url, a.ref.type)} alt={a.ref.alt.en || a.name} loading="lazy" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                </span>
                <span className="block p-3">
                  <span className="block truncate text-[0.8125rem] font-medium">{a.name}</span>
                  <span className="mt-0.5 block font-mono text-[0.6875rem] uppercase text-muted">
                    {a.ref.type === "video" ? "video " : ""}{a.ref.format} {a.ref.width && a.ref.height ? `/ ${a.ref.width}x${a.ref.height}` : ""} / {formatBytes(a.ref.bytes ?? 0)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelectedId(null)}>
        <DialogContent title={selected?.name ?? "Asset"} description="Alt text is used wherever this image appears." className="max-w-xl">
          {selected && (
            <div className="space-y-4">
              <div className="overflow-hidden rounded-md border border-border bg-background">
                {selected.ref.type === "video" ? (
                  <video controls preload="metadata" poster={videoPoster(selected.ref.url, 800) || undefined} className="mx-auto max-h-72 w-full" aria-label={altValue.en || selected.name}>
                    <source src={videoSrc(selected.ref.url, 800)} />
                  </video>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageSrc(selected.ref.url, 1000)} alt={altValue.en || selected.name} className="mx-auto max-h-72 object-contain" />
                )}
              </div>
              <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <div>
                  <dt className="text-muted">Format</dt>
                  <dd className="mt-0.5 font-mono uppercase">{selected.ref.format}</dd>
                </div>
                <div>
                  <dt className="text-muted">Dimensions</dt>
                  <dd className="mt-0.5 font-mono">{selected.ref.width ? `${selected.ref.width} x ${selected.ref.height}` : "Unknown"}</dd>
                </div>
                <div>
                  <dt className="text-muted">Size</dt>
                  <dd className="mt-0.5 font-mono">{formatBytes(selected.ref.bytes ?? 0)}</dd>
                </div>
                {selected.ref.durationSec !== undefined && (
                  <div>
                    <dt className="text-muted">Duration</dt>
                    <dd className="mt-0.5 font-mono">{Math.round(selected.ref.durationSec)} s</dd>
                  </div>
                )}
                <div className="col-span-2 sm:col-span-4">
                  <dt className="text-muted">Uploaded</dt>
                  <dd className="mt-0.5 font-mono">{selected.createdAt.slice(0, 10)}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap gap-2">
                <Badge tone={u?.inDraft ? "accent" : "neutral"}>{u?.inDraft ? "Used in draft" : "Not in draft"}</Badge>
                <Badge tone={u?.inPublished ? "cool" : "neutral"}>{u?.inPublished ? "Used on live site" : "Not live"}</Badge>
                {u?.inHistory && <Badge>In older versions</Badge>}
              </div>

              <LocalizedInput idPrefix="alt" label="Alt text" value={altValue} onChange={(value) => setAlt({ id: selected.id, value })} hint="Describe the image for screen readers." />

              {historyConfirm && (
                <p role="alert" className="rounded-md border border-accent bg-accent-soft p-3 text-[0.8125rem]">
                  This asset is used by older published versions. Deleting it will leave those versions without it if you roll back. Click delete again to confirm.
                </p>
              )}
              {blocked && (
                <p className="rounded-md border border-border-strong p-3 text-[0.8125rem] text-muted">
                  Remove this asset from {u?.inPublished ? "published" : "draft"} content before deleting it.
                </p>
              )}

              <div className="flex justify-between gap-2">
                <Button
                  variant="danger"
                  disabled={pending || blocked}
                  onClick={() =>
                    run(() => deleteMediaAction({ id: selected.id, confirmHistory: historyConfirm }), {
                      success: "Asset deleted",
                      onSuccess: () => setSelectedId(null),
                      onError: (r) => {
                        if (r.fieldErrors?.confirmHistory) setHistoryConfirm(true);
                      },
                    })
                  }
                >
                  <Trash2 />
                  Delete
                </Button>
                <Button
                  disabled={pending}
                  onClick={() => run(() => updateMediaAltAction({ id: selected.id, alt: altValue }), { success: "Alt text saved" })}
                >
                  Save alt text
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
