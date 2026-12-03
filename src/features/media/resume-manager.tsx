"use client";

import { useRef, useState } from "react";
import { FileText, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { formatBytes } from "@/lib/utils";
import type { Resume } from "@/lib/validation/content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import type { UploadMode } from "@/lib/cloudinary/kinds";
import { registerResumeAction, removeResumeAction, uploadResumeAction } from "./actions";
import { uploadToCloudinary, validateFile } from "./upload-client";

export function ResumeManager({
  slot,
  mode,
  title,
  description,
  draft,
  published,
}: {
  slot: "en" | "id";
  mode: UploadMode;
  title: string;
  description: string;
  draft: Resume | null;
  published: Resume | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { run, pending } = useAdminAction();
  const [progress, setProgress] = useState<number | null>(null);
  const [abort, setAbort] = useState<AbortController | null>(null);
  const router = useRouter();
  const differs = (draft?.url ?? null) !== (published?.url ?? null);

  async function uploadCloud(file: File) {
    const invalid = validateFile(file, "pdf");
    if (invalid) return toast.error(invalid);
    const controller = new AbortController();
    setAbort(controller);
    setProgress(0);
    try {
      const uploaded = await uploadToCloudinary(file, "pdf", { signal: controller.signal, onProgress: (p) => setProgress(Math.min(p, 95)) });
      setProgress(97);
      const res = await registerResumeAction({ slot, publicId: uploaded.publicId, fileName: file.name });
      if (res.ok) {
        toast.success("Resume saved to draft");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } catch (error) {
      if (!(error instanceof Error && error.message === "Upload cancelled.")) toast.error(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setProgress(null);
      setAbort(null);
    }
  }

  function onFile(file: File) {
    if (mode === "unavailable") return toast.error("Uploads need Cloudinary. Add the Cloudinary variables to .env.local.");
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) return toast.error("Choose a PDF file.");
    if (mode === "cloudinary") return void uploadCloud(file);
    if (file.size > 3 * 1024 * 1024) return toast.error("Resume must be 3 MB or smaller in prototype mode.");
    const fd = new FormData();
    fd.set("file", file);
    fd.set("slot", slot);
    run(() => uploadResumeAction(fd), { success: "Resume saved to draft" });
  }
  return (
    <div className="space-y-6">
      <Panel
        title={title}
        description={description}
        actions={
          draft ? (
            differs ? (
              <Badge tone="accent">Unpublished change</Badge>
            ) : (
              <Badge tone="cool">Live</Badge>
            )
          ) : (
            <Badge>None</Badge>
          )
        }
      >
        {draft ? (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-md border border-border-strong text-muted">
                <FileText className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="break-words text-sm font-medium">{draft.fileName}</p>
                <p className="mt-1 font-mono text-xs text-muted">
                  PDF / {formatBytes(draft.sizeBytes)} / uploaded {new Date(draft.uploadedAt).toISOString().slice(0, 10)}
                </p>
              </div>
            </div>
            <object data={draft.url} type="application/pdf" aria-label={`${title} preview`} className="h-[28rem] w-full rounded-md border border-border bg-background">
              <p className="p-4 text-sm text-muted">Your browser cannot preview PDFs here.</p>
            </object>
          </div>
        ) : (
          <p className="text-sm text-muted">No file uploaded.</p>
        )}

        {progress !== null && (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{progress >= 96 ? "Saving..." : "Uploading..."}</span>
              <span className="flex items-center gap-3 font-mono">
                {Math.round(progress)}%
                {abort && progress < 96 && (
                  <button type="button" onClick={() => abort.abort()} className="text-foreground underline underline-offset-2 hover:text-accent-text">
                    Cancel
                  </button>
                )}
              </span>
            </div>
            <div role="progressbar" aria-label={`Uploading ${title}`} aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1 overflow-hidden rounded-full bg-elevated">
              <div className="h-full bg-accent transition-[width] duration-[var(--duration-base)]" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={pending || progress !== null || mode === "unavailable"} onClick={() => inputRef.current?.click()}>
            <Upload />
            {draft ? "Replace PDF" : "Upload PDF"}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-label={`Upload ${title} PDF`}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onFile(f);
              e.target.value = "";
            }}
          />
          {draft && (
            <ConfirmDialog
              destructive
              pending={pending}
              title="Remove resume?"
              description="The resume is removed from the draft. The live site keeps its current file until you publish."
              confirmLabel="Remove"
              onConfirm={() => {
                run(() => removeResumeAction(slot), { success: "Resume removed from draft" });
              }}
              trigger={(open) => (
                <Button variant="danger" onClick={open}>
                  <Trash2 />
                  Remove
                </Button>
              )}
            />
          )}
        </div>
      </Panel>

      {published && differs && (
        <Panel title="Currently live" description="This file is what visitors download until you publish.">
          <p className="text-sm">{published.fileName}</p>
          <p className="mt-1 font-mono text-xs text-muted">{formatBytes(published.sizeBytes)}</p>
        </Panel>
      )}
    </div>
  );
}
