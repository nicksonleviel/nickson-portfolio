"use client";

import Link from "next/link";
import { useOptimistic, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Pencil, Search, Star, Trash2 } from "lucide-react";
import type { Category, Project } from "@/lib/validation/content";
import type { EntityState } from "@/services/publishing";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { SortableList } from "@/components/admin/sortable-list";
import { EmptyAdminState } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { cn } from "@/lib/utils";
import {
  deleteProjectAction,
  duplicateProjectAction,
  reorderProjectsAction,
  setProjectFlagsAction,
} from "./actions";

function StatusBadge({ project, state }: { project: Project; state: EntityState }) {
  if (project.visibility === "hidden") return <Badge>Hidden</Badge>;
  if (state === "new") return <Badge tone="accent">Unpublished</Badge>;
  if (state === "modified") return <Badge tone="accent">Modified</Badge>;
  return <Badge tone="cool">Published</Badge>;
}

export function ProjectsTable({
  projects,
  states,
  categories,
  kind,
}: {
  projects: Project[];
  states: Record<string, EntityState>;
  categories: Category[];
  kind: "project" | "side";
}) {
  const noun = kind === "side" ? "side project" : "project";
  const newHref = kind === "side" ? "/admin/projects/new?type=side" : "/admin/projects/new";
  const categoryLabel = (id: string) => categories.find((c) => c.id === id)?.name.en || id;
  const [query, setQuery] = useState("");
  const { run, pending } = useAdminAction();
  const [items, setOptimistic] = useOptimistic(projects, (_current, next: Project[]) => next);

  const filtering = query.trim().length > 0;
  /** Saves a new order. The list moves at once; the server catches up. */
  const reorder = (next: Project[]) =>
    run(
      async () => {
        setOptimistic(next);
        return reorderProjectsAction(next.map((p) => p.id));
      },
      { success: "Order saved to draft" },
    );
  /** One place up (-1) or down (+1). */
  const move = (id: string, by: -1 | 1) => {
    const from = items.findIndex((p) => p.id === id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= items.length) return;
    const next = [...items];
    [next[from], next[to]] = [next[to], next[from]];
    reorder(next);
  };
  const shown = filtering
    ? items.filter((p) => `${p.title.en} ${p.title.id} ${p.slug} ${p.technologies.join(" ")}`.toLowerCase().includes(query.toLowerCase()))
    : items;

  return (
    <div>
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <Input aria-label={`Search ${noun}s`} placeholder={`Search ${noun}s`} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
      </div>

      {items.length === 0 ? (
        <EmptyAdminState
          title={`No ${noun}s yet`}
          body={`Create your first ${noun}. It stays in draft until you publish.`}
          action={
            <Button asChild>
              <Link href={newHref}>New {noun}</Link>
            </Button>
          }
        />
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">No {noun}s match &ldquo;{query}&rdquo;.</p>
      ) : (
        <>
          {!filtering && (
            <p className="mb-3 text-xs text-muted">
              Drag the handle, or use the up and down arrows, to change the order. The public gallery and the homepage follow it after you publish.
            </p>
          )}
          <SortableList
            items={shown}
            onReorder={(next) => !filtering && reorder(next)}
            renderRow={(p, handle, { dragging }) => (
              <div
                className={cn(
                  "flex items-center gap-2 rounded-lg border bg-surface p-2.5 pr-3 transition-colors sm:gap-3",
                  dragging ? "border-accent" : "border-border hover:border-border-strong",
                )}
              >
                {!filtering ? handle : <span className="size-9 shrink-0" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/projects/${p.id}`} className="truncate text-sm font-medium hover:text-accent-text">
                      {p.title.en || "Untitled project"}
                    </Link>
                    <StatusBadge project={p} state={states[p.id] ?? "unchanged"} />
                  </div>
                  <p className="mt-0.5 truncate font-mono text-xs text-muted">
                    /{p.slug} / {categoryLabel(p.category)}
                    {p.year ? ` / ${p.year}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  {!filtering && (
                    <>
                      <Button variant="ghost" size="icon-sm" aria-label={`Move ${p.title.en || "project"} up`} disabled={pending || items[0]?.id === p.id} onClick={() => move(p.id, -1)}>
                        <ArrowUp />
                      </Button>
                      <Button variant="ghost" size="icon-sm" aria-label={`Move ${p.title.en || "project"} down`} disabled={pending || items.at(-1)?.id === p.id} onClick={() => move(p.id, 1)}>
                        <ArrowDown />
                      </Button>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={p.featured ? "Remove from featured" : "Feature on homepage"}
                    aria-pressed={p.featured}
                    disabled={pending}
                    onClick={() => run(() => setProjectFlagsAction({ id: p.id, featured: !p.featured }), { success: p.featured ? "Removed from featured" : "Featured on homepage" })}
                    className={p.featured ? "text-accent-text" : undefined}
                  >
                    <Star className={cn(p.featured && "fill-current")} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={p.visibility === "visible" ? "Hide from visitors" : "Make visible"}
                    disabled={pending}
                    onClick={() =>
                      run(() => setProjectFlagsAction({ id: p.id, visibility: p.visibility === "visible" ? "hidden" : "visible" }), {
                        success: p.visibility === "visible" ? "Hidden in draft" : "Visible in draft",
                      })
                    }
                  >
                    {p.visibility === "visible" ? <Eye /> : <EyeOff />}
                  </Button>
                  <Button asChild variant="ghost" size="icon-sm" aria-label={`Edit ${p.title.en}`}>
                    <Link href={`/admin/projects/${p.id}`}>
                      <Pencil />
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Duplicate"
                    disabled={pending}
                    onClick={() => run(() => duplicateProjectAction({ id: p.id }), { success: "Duplicated as a hidden draft" })}
                  >
                    <Copy />
                  </Button>
                  <ConfirmDialog
                    destructive
                    pending={pending}
                    title="Delete project?"
                    description={`"${p.title.en || p.slug}" will be removed from the draft. If it is published it stays live until you publish again, and you can restore it by rolling back.`}
                    confirmLabel="Delete"
                    onConfirm={() => {
                      run(() => deleteProjectAction({ id: p.id }), { success: "Project deleted from draft" });
                    }}
                    trigger={(open) => (
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${p.title.en}`} onClick={open}>
                        <Trash2 />
                      </Button>
                    )}
                  />
                </div>
              </div>
            )}
          />
        </>
      )}
    </div>
  );
}
