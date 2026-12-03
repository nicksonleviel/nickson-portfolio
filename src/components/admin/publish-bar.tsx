"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, Rocket } from "lucide-react";
import { publishAction } from "@/features/publishing/actions";
import type { PublishIssue } from "@/services/publishing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { useAdminAction } from "./use-admin-action";

export type PublishStatus = {
  changes: number;
  issues: PublishIssue[];
  activeVersion: number | null;
};

export function PublishDialog({
  status,
  open,
  onOpenChange,
}: {
  status: PublishStatus;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [note, setNote] = useState("");
  const { run, pending } = useAdminAction();
  const errors = status.issues.filter((i) => i.level === "error");
  const warnings = status.issues.filter((i) => i.level === "warning");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title="Publish changes"
        description="Publishing creates a new immutable version and makes it live. You can roll back at any time."
      >
        <div className="space-y-4">
          {errors.length > 0 && (
            <div role="alert" className="rounded-md border border-accent bg-accent-soft p-3">
              <p className="flex items-center gap-2 text-sm font-medium text-accent-text">
                <AlertTriangle className="size-4" aria-hidden />
                Fix these before publishing
              </p>
              <ul className="mt-2 space-y-1 text-[0.8125rem] text-foreground">
                {errors.map((i, n) => (
                  <li key={n}>
                    <span className="text-muted">{i.area}:</span> {i.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {warnings.length > 0 && (
            <div className="rounded-md border border-border-strong p-3">
              <p className="text-sm font-medium">Warnings</p>
              <ul className="mt-2 space-y-1 text-[0.8125rem] text-muted">
                {warnings.map((i, n) => (
                  <li key={n}>
                    {i.area}: {i.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {errors.length === 0 && warnings.length === 0 && (
            <p className="flex items-center gap-2 text-sm text-muted">
              <CheckCircle2 className="size-4 text-cool" aria-hidden />
              Validation passed. {status.changes} change(s) will go live.
            </p>
          )}
          <Field label="Version note" htmlFor="publish-note" hint="Optional. Shown in publishing history.">
            <Input id="publish-note" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="What changed?" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              disabled={pending || errors.length > 0}
              onClick={() =>
                run(() => publishAction({ note }), {
                  success: "Published. The live site now shows this version.",
                  onSuccess: () => {
                    onOpenChange(false);
                    setNote("");
                  },
                })
              }
            >
              <Rocket />
              {pending ? "Publishing..." : "Publish now"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PublishBar({ status }: { status: PublishStatus }) {
  const [open, setOpen] = useState(false);
  const upToDate = status.changes === 0;

  return (
    <div className="flex items-center gap-2">
      <Badge tone={upToDate ? "cool" : "accent"} className="hidden sm:inline-flex">
        {upToDate ? (
          <>
            <CheckCircle2 className="size-3" aria-hidden />
            {status.activeVersion ? `Live v${status.activeVersion}` : "Up to date"}
          </>
        ) : (
          `${status.changes} unpublished`
        )}
      </Badge>
      <Button asChild variant="secondary" size="sm">
        <Link href="/admin/preview/en" target="_blank">
          <Eye />
          <span className="hidden sm:inline">Preview</span>
        </Link>
      </Button>
      <Button size="sm" onClick={() => setOpen(true)} disabled={upToDate && !!status.activeVersion}>
        <Rocket />
        Publish
      </Button>
      <PublishDialog status={status} open={open} onOpenChange={setOpen} />
    </div>
  );
}
