"use client";

import { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { uid } from "@/lib/utils";
import type { Focus, SkillCategory } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FocusTags } from "@/components/admin/focus-tags";
import { FormFooter } from "@/components/admin/form-footer";
import { LocalizedInput } from "@/components/admin/localized-field";
import { SortableList } from "@/components/admin/sortable-list";
import { EmptyAdminState } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveSkillsAction } from "./actions";

const SUGGESTED = [
  "iOS Development",
  "Programming Languages",
  "Software Engineering",
  "AI / Machine Learning",
  "Web Development",
  "Development Tools",
];

export function SkillsEditor({ initial, focuses }: { initial: SkillCategory[]; focuses: Focus[] }) {
  const [cats, setCats] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const { run, pending } = useAdminAction();
  const dirty = JSON.stringify(cats) !== saved;

  const update = (id: string, patch: Partial<SkillCategory>) => setCats((c) => c.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const addCategory = (name = "") =>
    setCats((c) => [
      ...c,
      { id: uid("cat"), name: { en: name, id: "" }, description: { en: "", id: "" }, showOnHome: true, order: c.length, skills: [] },
    ]);

  function addSkill(cat: SkillCategory) {
    const name = (drafts[cat.id] ?? "").trim();
    if (!name || cat.skills.some((s) => s.name.toLowerCase() === name.toLowerCase())) return;
    update(cat.id, { skills: [...cat.skills, { id: uid("sk"), name: name.slice(0, 60), level: { en: "", id: "" }, focuses: [] }] });
    setDrafts((d) => ({ ...d, [cat.id]: "" }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(() => saveSkillsAction(cats.map((c, i) => ({ ...c, order: i }))), { onSuccess: () => setSaved(JSON.stringify(cats)) });
  }

  return (
    <form onSubmit={submit}>
      {cats.length === 0 ? (
        <EmptyAdminState
          title="No skill categories yet"
          body="Add categories that reflect your own experience. Nothing is shown publicly unless you add it."
          action={<Button type="button" onClick={() => addCategory()}>Add category</Button>}
        />
      ) : (
        <SortableList
          items={cats}
          onReorder={setCats}
          renderRow={(cat, handle) => (
            <div className="rounded-lg border border-border bg-surface">
              <div className="flex items-start gap-2 p-3">
                <div className="pt-6">{handle}</div>
                <div className="min-w-0 flex-1">
                  <LocalizedInput idPrefix={`cat-${cat.id}`} label="Category name" value={cat.name} onChange={(name) => update(cat.id, { name })} />
                  <LocalizedInput idPrefix={`catd-${cat.id}`} label="Description" hint="Optional" value={cat.description} onChange={(description) => update(cat.id, { description })} />

                  {cat.skills.length > 0 && <p className="mb-2 mt-3 text-xs text-muted">Highlight a focus to show that skill first in that view.</p>}
                  <ul className="mb-4 divide-y divide-border rounded-md border border-border empty:hidden">
                    {cat.skills.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-1.5 pl-3 pr-1.5 text-sm">
                        <span className="min-w-32 flex-1 break-words">{s.name}</span>
                        <FocusTags
                          label={`Focus for ${s.name}`}
                          focuses={focuses}
                          value={s.focuses}
                          onChange={(next) => update(cat.id, { skills: cat.skills.map((x) => (x.id === s.id ? { ...x, focuses: next } : x)) })}
                          compact
                          className="order-last w-full sm:order-none sm:w-auto"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${s.name}`}
                          onClick={() => update(cat.id, { skills: cat.skills.filter((x) => x.id !== s.id) })}
                          className="grid size-7 place-items-center rounded-xs text-muted hover:bg-border-strong hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-2">
                    <Field label="Add skill" htmlFor={`add-${cat.id}`} className="flex-1">
                      <Input
                        id={`add-${cat.id}`}
                        value={drafts[cat.id] ?? ""}
                        placeholder="Skill name, then Enter"
                        onChange={(e) => setDrafts((d) => ({ ...d, [cat.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addSkill(cat);
                          }
                        }}
                      />
                    </Field>
                    <Button type="button" variant="secondary" className="mt-6" onClick={() => addSkill(cat)}>
                      <Plus />
                      Add
                    </Button>
                  </div>
                  <SwitchRow id={`home-${cat.id}`} label="Show on homepage" checked={cat.showOnHome} onCheckedChange={(v) => update(cat.id, { showOnHome: v })} />
                </div>
                <ConfirmDialog
                  destructive
                  title="Delete category?"
                  description={`"${cat.name.en || "Untitled"}" and its ${cat.skills.length} skill(s) will be removed from the draft after you save.`}
                  confirmLabel="Delete"
                  onConfirm={() => setCats((c) => c.filter((x) => x.id !== cat.id))}
                  trigger={(open) => (
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Delete category" onClick={open}>
                      <Trash2 />
                    </Button>
                  )}
                />
              </div>
            </div>
          )}
        />
      )}

      <div className="mt-5 rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => addCategory()}>
            <Plus />
            New category
          </Button>
          <span className="text-xs text-muted">Quick start:</span>
          {SUGGESTED.filter((s) => !cats.some((c) => c.name.en === s)).map((s) => (
            <Button key={s} type="button" variant="ghost" size="sm" onClick={() => addCategory(s)}>
              {s}
            </Button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted">Suggested names are only labels. No skills are added for you, and no proficiency percentages are used.</p>
      </div>

      <FormFooter dirty={dirty} pending={pending} onReset={() => setCats(JSON.parse(saved))} />
    </form>
  );
}
