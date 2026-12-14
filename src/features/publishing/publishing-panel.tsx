"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, History, RotateCcw, Rocket, Undo2 } from "lucide-react";
import type { PublishIssue } from "@/services/publishing";
import type { VersionRecord } from "@/repositories/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { PublishDialog } from "@/components/admin/publish-bar";
import { Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { discardDraftAction, rollbackAction } from "./actions";

function when(iso: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(iso)) + " UTC";
}

export function PublishingPanel({
  changeLines,
  total,
  issues,
  versions,
  activeVersion,
}: {
  changeLines: string[];
  total: number;
  issues: PublishIssue[];
  versions: VersionRecord[];
  activeVersion: number | null;
}) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useAdminAction();
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");

  return (
    <div className="space-y-6">
      <Panel
        title="Draft"
        description="What would change on the live site if you published now."
        actions={total === 0 ? <Badge tone="cool">Matches live</Badge> : <Badge tone="accent">{total} change(s)</Badge>}
      >
        {changeLines.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted">
            <CheckCircle2 className="size-4 text-cool" aria-hidden />
            The draft is identical to the live version.
          </p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {changeLines.map((l) => (
              <li key={l} className="flex items-start gap-2">
                <span aria-hidden className="mt-2 size-1.5 shrink-0 bg-accent" />
                {l}
              </li>
            ))}
          </ul>
        )}

        {(errors.length > 0 || warnings.length > 0) && (
          <div className="mt-6 space-y-2 border-t border-border pt-5">
            {errors.map((i, n) => (
              <p key={`e${n}`} className="flex items-start gap-2 text-[0.8125rem]">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent-text" aria-hidden />
                <span>
                  <span className="text-muted">{i.area}:</span> {i.message}
                </span>
              </p>
            ))}
            {warnings.map((i, n) => (
              <p key={`w${n}`} className="flex items-start gap-2 text-[0.8125rem] text-muted">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  {i.area}: {i.message}
                </span>
              </p>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={() => setOpen(true)} disabled={errors.length > 0 || (total === 0 && !!activeVersion)}>
            <Rocket />
            Publish
          </Button>
          <Button asChild variant="secondary">
            <Link href="/admin/preview/en" target="_blank">
              <Eye />
              Preview draft
            </Link>
          </Button>
          <ConfirmDialog
            destructive
            pending={pending}
            title="Discard all draft changes?"
            description="The draft is reset to the live version. Unpublished edits and new visible projects are lost and cannot be recovered. Hidden projects that are not live are kept."
            confirmLabel="Discard changes"
            onConfirm={() => {
              run(() => discardDraftAction(), { success: "Draft reset to the live version" });
            }}
            trigger={(openDialog) => (
              <Button variant="ghost" disabled={total === 0 || !activeVersion} onClick={openDialog}>
                <Undo2 />
                Discard draft
              </Button>
            )}
          />
        </div>
      </Panel>

      <Panel title="Version history" description="Every publish creates an immutable version. Roll back by making an earlier version live again.">
        {versions.length === 0 ? (
          <p className="text-sm text-muted">No versions yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {versions.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                <span className="grid size-9 shrink-0 place-items-center rounded-md border border-border-strong">
                  <History className="size-4 text-muted" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    Version {v.number}
                    {v.active && <Badge tone="cool">Live</Badge>}
                  </p>
                  <p className="mt-0.5 truncate text-[0.8125rem] text-muted">{v.note || "No note"}</p>
                  <p className="mt-0.5 font-mono text-[0.6875rem] text-muted">
                    {when(v.createdAt)} / {v.projectCount} project(s)
                  </p>
                </div>
                {!v.active && (
                  <ConfirmDialog
                    pending={pending}
                    title={`Roll back to version ${v.number}?`}
                    description="This version becomes the live site immediately. Your current draft is not changed, so you can keep editing and publish again later."
                    confirmLabel="Restore this version"
                    onConfirm={() => {
                      run(() => rollbackAction({ versionId: v.id }), { success: `Version ${v.number} is now live` });
                    }}
                    trigger={(openDialog) => (
                      <Button variant="secondary" size="sm" disabled={pending} onClick={openDialog}>
                        <RotateCcw />
                        Restore
                      </Button>
                    )}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <PublishDialog status={{ changes: total, issues, activeVersion }} open={open} onOpenChange={setOpen} />
    </div>
  );
}
