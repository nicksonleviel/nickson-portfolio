"use client";

import { useOptimistic, useState, type ComponentType } from "react";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import type { ActionResult } from "@/lib/action-result";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { SortableList } from "@/components/admin/sortable-list";
import { EmptyAdminState } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";

export type EntryFormProps<T> = {
  initial: T;
  pending: boolean;
  onSubmit: (value: T) => void;
  onCancel: () => void;
};

/**
 * Generic list + dialog editor for ordered entries (experience, education).
 * One implementation, so reorder/delete/save behave identically everywhere.
 */
export function EntryManager<T extends { id: string; showOnHome: boolean }>({
  entries,
  noun,
  blank,
  title,
  subtitle,
  Form,
  save,
  remove,
  reorder,
}: {
  entries: T[];
  noun: string;
  blank: () => T;
  title: (e: T) => string;
  subtitle: (e: T) => string;
  Form: ComponentType<EntryFormProps<T>>;
  save: (e: T) => Promise<ActionResult<unknown>>;
  remove: (id: string) => Promise<ActionResult<unknown>>;
  reorder: (ids: string[]) => Promise<ActionResult<unknown>>;
}) {
  const { run, pending } = useAdminAction();
  const [editing, setEditing] = useState<T | null>(null);
  const [items, setOptimistic] = useOptimistic(entries, (_c, next: T[]) => next);

  return (
    <div>
      <div className="mb-5 flex justify-end">
        <Button onClick={() => setEditing(blank())}>
          <Plus />
          Add {noun}
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyAdminState
          title={`No ${noun} entries yet`}
          body={`Add your first ${noun} entry. It appears on the public site only after you publish.`}
          action={<Button onClick={() => setEditing(blank())}>Add {noun}</Button>}
        />
      ) : (
        <SortableList
          items={items}
          onReorder={(next) =>
            run(
              async () => {
                setOptimistic(next);
                return reorder(next.map((e) => e.id));
              },
              { success: "Order saved to draft" },
            )
          }
          renderRow={(e, handle) => (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-surface p-2.5 pr-3 transition-colors hover:border-border-strong sm:gap-3">
              {handle}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{title(e) || "Untitled"}</p>
                <p className="mt-0.5 truncate text-[0.8125rem] text-muted">{subtitle(e)}</p>
              </div>
              {e.showOnHome && (
                <Badge tone="cool" className="hidden sm:inline-flex">
                  <Eye className="size-3" aria-hidden /> Home
                </Badge>
              )}
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${title(e)}`} onClick={() => setEditing(e)}>
                <Pencil />
              </Button>
              <ConfirmDialog
                destructive
                pending={pending}
                title={`Delete ${noun} entry?`}
                description={`"${title(e)}" will be removed from the draft.`}
                confirmLabel="Delete"
                onConfirm={() => {
                  run(() => remove(e.id), { success: "Deleted from draft" });
                }}
                trigger={(open) => (
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${title(e)}`} onClick={open}>
                    <Trash2 />
                  </Button>
                )}
              />
            </div>
          )}
        />
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent
          title={editing && entries.some((x) => x.id === editing.id) ? `Edit ${noun}` : `Add ${noun}`}
          description="Saved to the draft. Publish to make it public."
          className="max-w-2xl"
        >
          {editing && (
            <Form
              key={editing.id}
              initial={editing}
              pending={pending}
              onCancel={() => setEditing(null)}
              onSubmit={(value) => run(() => save(value), { onSuccess: () => setEditing(null) })}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
