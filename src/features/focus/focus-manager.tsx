"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Plus, Trash2 } from "lucide-react";
import { slugify } from "@/lib/utils";
import type { Focus } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormFooter } from "@/components/admin/form-footer";
import { LocalizedInput } from "@/components/admin/localized-field";
import { SortableList } from "@/components/admin/sortable-list";
import { EmptyAdminState } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveFocusesAction } from "./actions";

type Usage = Record<string, { projects: number; skills: number }>;

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const empty = () => ({ en: "", id: "" });

/** Roles you apply for. Each has a link code and optional hero text that replaces the profile text. */
export function FocusManager({ initial, usage }: { initial: Focus[]; usage: Usage }) {
  const [items, setItems] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [name, setName] = useState("");
  /** Null until typed in: the code then follows the name. */
  const [typedCode, setTypedCode] = useState<string | null>(null);
  const { run, pending } = useAdminAction();

  const dirty = JSON.stringify(items) !== saved;
  const code = slugify(typedCode ?? name);
  const taken = items.some((f) => f.id === code);
  const canAdd = !!name.trim() && !!code && !taken && items.length < 12;
  const patch = (id: string, p: Partial<Focus>) => setItems((cur) => cur.map((f) => (f.id === id ? { ...f, ...p } : f)));

  function add() {
    if (!canAdd) return;
    setItems((cur) => [...cur, { id: code, name: { en: name.trim(), id: "" }, title: empty(), subtitle: empty(), intro: empty(), order: cur.length }]);
    setName("");
    setTypedCode(null);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(() => saveFocusesAction(items.map((f, order) => ({ ...f, order }))), { onSuccess: () => setSaved(JSON.stringify(items)) });
  }

  const addOnEnter = (e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    add();
  };

  return (
    <form onSubmit={submit}>
      {items.length === 0 ? (
        <EmptyAdminState title="No focuses" body="Add one for each kind of role you apply for." />
      ) : (
        <SortableList
          items={items}
          onReorder={setItems}
          className="space-y-4"
          renderRow={(f, handle) => {
            const used = usage[f.id] ?? { projects: 0, skills: 0 };
            return (
              <section aria-label={f.name.en || f.id} className="rounded-lg border border-border bg-surface">
                <header className="flex items-center gap-2 border-b border-border p-2.5">
                  {handle}
                  <p className="min-w-0 flex-1 truncate font-mono text-xs text-muted">
                    <span className="text-foreground">?focus={f.id}</span> / {count(used.projects, "project")}, {count(used.skills, "skill")}
                  </p>
                  {saved.includes(`"id":"${f.id}"`) && (
                    <Button asChild variant="ghost" size="icon-sm">
                      <Link href={`/admin/preview/en?focus=${f.id}`} aria-label={`Preview ${f.name.en || f.id}`}>
                        <Eye />
                      </Link>
                    </Button>
                  )}
                  <ConfirmDialog
                    destructive
                    title="Delete focus?"
                    description={`After you save and publish, links with ?focus=${f.id} show the normal site. Its tags on projects and skills are ignored.`}
                    confirmLabel="Delete"
                    onConfirm={() => setItems((cur) => cur.filter((x) => x.id !== f.id))}
                    trigger={(open) => (
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${f.name.en || f.id}`} onClick={open}>
                        <Trash2 />
                      </Button>
                    )}
                  />
                </header>
                <div className="p-4">
                  <LocalizedInput idPrefix={`${f.id}-name`} label="Name" value={f.name} onChange={(v) => patch(f.id, { name: v })} />
                  <p className="mb-3 mt-1 text-[0.8125rem] text-muted">Hero text for this focus. Anything left empty in both languages uses your profile.</p>
                  <LocalizedInput idPrefix={`${f.id}-title`} label="Professional title" value={f.title} onChange={(v) => patch(f.id, { title: v })} />
                  <LocalizedInput idPrefix={`${f.id}-subtitle`} label="Secondary description" value={f.subtitle} onChange={(v) => patch(f.id, { subtitle: v })} />
                  <LocalizedInput idPrefix={`${f.id}-intro`} label="Introduction" multiline value={f.intro} onChange={(v) => patch(f.id, { intro: v })} />
                </div>
              </section>
            );
          }}
        />
      )}

      <div className="mt-5 grid items-start gap-x-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="New focus" htmlFor="focus-name">
          <Input id="focus-name" placeholder="AI Engineer" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={addOnEnter} />
        </Field>
        <Field
          label="Link code"
          htmlFor="focus-code"
          error={taken ? "That code is already used." : undefined}
          hint={code ? `?focus=${code}. It cannot be changed later.` : "Short and lowercase, such as ai"}
        >
          <Input id="focus-code" placeholder="ai" maxLength={40} value={typedCode ?? code} aria-invalid={taken} onChange={(e) => setTypedCode(e.target.value)} onKeyDown={addOnEnter} />
        </Field>
        <Button type="button" variant="secondary" className="sm:mt-6" onClick={add} disabled={!canAdd}>
          <Plus />
          Add
        </Button>
      </div>

      <FormFooter dirty={dirty} pending={pending} onReset={() => setItems(JSON.parse(saved))} />
    </form>
  );
}
