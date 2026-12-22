"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, CheckCircle2, Search, Trash2, Upload, X } from "lucide-react";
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
import { deleteManyMediaAction, deleteMediaAction, updateMediaAltAction } from "./actions";
import { acceptFor, uploadMedia } from "./upload-media";

type Upload = {
  key: string;
  name: string;
  progress: number;
  status: "reading" | "uploading" | "saving" | "done" | "error";
  error?: string;
  abort?: AbortController;
};

export function MediaLibrary({
  assets,
  usage,
  places,
  mode,
}: {
  assets: MediaAsset[];
  usage: Record<string, MediaUsage>;
  /** Where each asset is used on the draft or live site, in words. */
  places: Record<string, string[]>;
  mode: UploadMode;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const { run, pending } = useAdminAction();
  const [alt, setAlt] = useState<{ id: string; value: { en: string; id: string } } | null>(null);
  const [historyConfirm, setHistoryConfirm] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Selecting several assets to delete at once.
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkHistory, setBulkHistory] = useState(false);

  const selected = assets.find((a) => a.id === selectedId) ?? null;
  const shown = assets.filter((a) => a.name.toLowerCase().includes(query.toLowerCase()));
  const altValue = selected ? (alt?.id === selected.id ? alt.value : selected.ref.alt) : { en: "", id: "" };

  const patchUpload = (key: string, patch: Partial<Upload>) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  async function handleFiles(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      const key = `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 6)}`;
      setUploads((list) => [...list, { key, name: file.name, progress: 0, status: "uploading" }]);
      try {
        await uploadMedia(file, mode, (s) => patchUpload(key, { status: s.status, progress: s.progress, abort: s.cancellable }));
        patchUpload(key, { status: "done", progress: 100, abort: undefined });
        toast.success(`${file.name} uploaded`);
        router.refresh();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Upload failed.";
        patchUpload(key, { status: "error", error: message, abort: undefined });
        if (message !== "Upload cancelled.") toast.error(`${file.name}: ${message}`);
      }
    }
  }
  const u = selected ? usage[selected.id] : undefined;
  const blocked = !!u && (u.inDraft || u.inPublished);
  const inUse = (id: string) => !!usage[id] && (usage[id].inDraft || usage[id].inPublished);
  const free = assets.filter((a) => !inUse(a.id));
  const pickedList = [...picked].filter((id) => assets.some((a) => a.id === id));
  const pickedHistory = pickedList.filter((id) => usage[id]?.inHistory).length;

  const toggle = (id: string) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const stopSelecting = () => {
    setSelecting(false);
    setPicked(new Set());
  };
  const openAsset = (id: string) => {
    setSelectedId(id);
    setHistoryConfirm(false);
    setConfirmDelete(false);
  };

  function deletePicked() {
    run(() => deleteManyMediaAction({ ids: pickedList, confirmHistory: bulkHistory }), {
      success: "",
      onSuccess: ({ deleted, refused }) => {
        if (deleted.length > 0) toast.success(`${deleted.length} asset${deleted.length === 1 ? "" : "s"} deleted from the library and Cloudinary`);
        // History-only assets left out on purpose are not an error.
        const problems = refused.filter((r) => r.reason !== "history");
        if (problems.length > 0) toast.error(problems.map((r) => r.message).join(" "));
        setBulkOpen(false);
        setBulkHistory(false);
        setPicked(new Set(refused.map((r) => r.id)));
        if (refused.length === 0) setSelecting(false);
      },
    });
  }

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
          accept={acceptFor(mode, "any")}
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
        {selecting ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm" aria-live="polite">
              {pickedList.length} selected
            </p>
            <Button variant="ghost" size="sm" disabled={free.length === 0} onClick={() => setPicked(new Set(free.map((a) => a.id)))}>
              Select all unused ({free.length})
            </Button>
            <Button variant="danger" size="sm" disabled={pickedList.length === 0 || pending} onClick={() => setBulkOpen(true)}>
              <Trash2 />
              Delete
            </Button>
            <Button variant="ghost" size="sm" onClick={stopSelecting}>
              <X />
              Done
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <p className="text-xs text-muted">
              {assets.length} asset(s), {free.length} unused
            </p>
            {assets.length > 0 && (
              <Button variant="secondary" size="sm" onClick={() => setSelecting(true)}>
                Select
              </Button>
            )}
          </div>
        )}
      </div>

      {assets.length === 0 ? (
        <EmptyAdminState title="No media yet" body="Uploaded images appear here and can be reused across the profile and projects." />
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">No assets match &ldquo;{query}&rdquo;.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {shown.map((a) => {
            const used = inUse(a.id);
            const on = picked.has(a.id);
            return (
            <li key={a.id}>
              <button
                type="button"
                // In select mode an asset in use cannot be picked: it has to be removed from the content first.
                disabled={selecting && used}
                aria-pressed={selecting ? on : undefined}
                title={selecting && used ? `In use: ${places[a.id]?.join(", ") || "draft or live site"}` : undefined}
                onClick={() => (selecting ? toggle(a.id) : openAsset(a.id))}
                className={cn(
                  "group relative block w-full overflow-hidden rounded-lg border bg-surface text-left transition-[border-color,opacity] disabled:cursor-not-allowed disabled:opacity-50",
                  on ? "border-accent ring-2 ring-accent" : "border-border hover:border-border-strong",
                )}
              >
                {selecting && !used && (
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-2 top-2 z-10 grid size-6 place-items-center rounded-full border-2 transition-colors",
                      on ? "border-accent bg-accent text-accent-foreground" : "border-white/80 bg-black/40 text-transparent",
                    )}
                  >
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
                {used && (
                  <span className="absolute right-2 top-2 z-10 rounded-full bg-black/70 px-2 py-0.5 text-[0.6875rem] font-medium text-white">
                    {usage[a.id]?.inPublished ? "Live" : "In draft"}
                  </span>
                )}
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
            );
          })}
        </ul>
      )}

      <Dialog open={bulkOpen} onOpenChange={(o) => !pending && setBulkOpen(o)}>
        <DialogContent
          title={`Delete ${pickedList.length} asset${pickedList.length === 1 ? "" : "s"}?`}
          description="They are removed from the media library and deleted from Cloudinary. This cannot be undone."
        >
          {pickedHistory > 0 && (
            <label className="mt-2 flex items-start gap-3 rounded-md border border-border-strong p-3 text-[0.8125rem]">
              <input type="checkbox" className="mt-0.5" checked={bulkHistory} onChange={(e) => setBulkHistory(e.target.checked)} />
              <span>
                {pickedHistory} of them {pickedHistory === 1 ? "is" : "are"} used by older published versions. Delete {pickedHistory === 1 ? "it" : "them"} too? Rolling back to
                those versions would then show {pickedHistory === 1 ? "it" : "them"} as missing. Otherwise {pickedHistory === 1 ? "it is" : "they are"} kept.
              </span>
            </label>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" disabled={pending} onClick={() => setBulkOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={pending} aria-busy={pending} onClick={deletePicked}>
              <Trash2 />
              {pending ? "Deleting..." : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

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
                <div className="rounded-md border border-border-strong p-3 text-[0.8125rem] text-muted">
                  <p>To delete it, remove it from these places first, then save{u?.inPublished ? " and publish" : ""}:</p>
                  {(places[selected.id]?.length ?? 0) > 0 && (
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-foreground">
                      {places[selected.id].map((place) => (
                        <li key={place}>{place}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              {confirmDelete && !historyConfirm && (
                <p role="alert" className="rounded-md border border-accent bg-accent-soft p-3 text-[0.8125rem]">
                  This removes the asset from the library and deletes the file from Cloudinary. It cannot be undone. Click delete again to confirm.
                </p>
              )}

              <div className="flex justify-between gap-2">
                <Button
                  variant="danger"
                  disabled={pending || blocked}
                  onClick={() => {
                    // First click asks, second click deletes.
                    if (!confirmDelete) return setConfirmDelete(true);
                    run(() => deleteMediaAction({ id: selected.id, confirmHistory: historyConfirm }), {
                      success: "Deleted from the library and Cloudinary",
                      onSuccess: () => setSelectedId(null),
                      onError: (r) => {
                        if (r.fieldErrors?.confirmHistory) setHistoryConfirm(true);
                      },
                    });
                  }}
                >
                  <Trash2 />
                  {confirmDelete ? "Confirm delete" : "Delete"}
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
