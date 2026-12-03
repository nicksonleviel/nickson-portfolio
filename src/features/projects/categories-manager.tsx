"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { slugify } from "@/lib/utils";
import type { Category } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { SortableList } from "@/components/admin/sortable-list";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveCategoriesAction } from "./actions";

/**
 * Category names in English and Indonesian. The id is the stable value stored on
 * projects, so it is fixed once saved. Categories with no published projects are
 * hidden from the public filter automatically.
 */
export function CategoriesManager({ categories, usage }: { categories: Category[]; usage: Record<string, number> }) {
  const [items, setItems] = useState(categories);
  const [saved, setSaved] = useState(() => JSON.stringify(categories));
  const [newEn, setNewEn] = useState("");
  const { run, pending } = useAdminAction();
  const dirty = JSON.stringify(items) !== saved;

  const patch = (id: string, name: Partial<Category["name"]>) =>
    setItems((cur) => cur.map((c) => (c.id === id ? { ...c, name: { ...c.name, ...name } } : c)));

  function add() {
    const name = newEn.trim();
    if (!name) return;
    let id = slugify(name) || "category";
    for (let i = 2; items.some((c) => c.id === id); i++) id = `${slugify(name) || "category"}-${i}`;
    setItems((cur) => [...cur, { id, name: { en: name, id: "" }, order: cur.length }]);
    setNewEn("");
  }

  function save() {
    run(() => saveCategoriesAction(items.map((c, order) => ({ ...c, order }))), {
      success: "Categories saved to draft",
      onSuccess: () => setSaved(JSON.stringify(items)),
    });
  }

  return (
    <div>
      <SortableList
        items={items}
        onReorder={setItems}
        renderRow={(c, handle) => {
          const used = usage[c.id] ?? 0;
          return (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-surface p-2.5">
              {handle}
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                <Input aria-label={`${c.id} name (English)`} placeholder="English name" value={c.name.en} onChange={(e) => patch(c.id, { en: e.target.value })} />
                <Input aria-label={`${c.id} name (Indonesian)`} placeholder="Indonesian name (optional)" value={c.name.id} onChange={(e) => patch(c.id, { id: e.target.value })} />
                <p className="font-mono text-[0.6875rem] text-muted sm:col-span-2">
                  {c.id} / {used} {used === 1 ? "project" : "projects"}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={used > 0 ? `Cannot delete ${c.name.en}: ${used} projects use it` : `Delete ${c.name.en}`}
                disabled={used > 0}
                onClick={() => setItems((cur) => cur.filter((x) => x.id !== c.id))}
              >
                <Trash2 />
              </Button>
            </div>
          );
        }}
      />
      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="w-full max-w-xs">
          <label htmlFor="new-category" className="mb-1.5 block text-[0.8125rem] font-medium">
            New category
          </label>
          <Input
            id="new-category"
            placeholder="English name"
            value={newEn}
            onChange={(e) => setNewEn(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add();
              }
            }}
          />
        </div>
        <Button type="button" variant="secondary" onClick={add} disabled={!newEn.trim() || items.length >= 30}>
          <Plus />
          Add
        </Button>
        <Button type="button" className="ml-auto" onClick={save} disabled={pending || !dirty}>
          {pending ? "Saving..." : "Save categories"}
        </Button>
      </div>
    </div>
  );
}
