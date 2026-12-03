"use client";

import { useRef } from "react";
import { FileText, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { formatBytes } from "@/lib/utils";
import type { Resume } from "@/lib/validation/content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { removeResumeAction, uploadResumeAction } from "./actions";

export function ResumeManager({ draft, published }: { draft: Resume | null; published: Resume | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { run, pending } = useAdminAction();
  const differs = (draft?.url ?? null) !== (published?.url ?? null);

  function onFile(file: File) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Choose a PDF file.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.error("Resume must be 3 MB or smaller in this prototype.");
      return;
    }
    const fd = new FormData();
    fd.set("file", file);
    run(() => uploadResumeAction(fd), { success: "Resume saved to draft" });
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Active resume"
        description="Visitors download the published version. Uploading here changes the draft only."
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
            <object data={draft.url} type="application/pdf" aria-label="Resume preview" className="h-[28rem] w-full rounded-md border border-border bg-background">
              <p className="p-4 text-sm text-muted">Your browser cannot preview PDFs here.</p>
            </object>
          </div>
        ) : (
          <p className="text-sm text-muted">No resume uploaded. The download button stays hidden on the public site until one is published.</p>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={pending} onClick={() => inputRef.current?.click()}>
            <Upload />
            {draft ? "Replace PDF" : "Upload PDF"}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-label="Upload resume PDF"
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
                run(() => removeResumeAction(), { success: "Resume removed from draft" });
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
