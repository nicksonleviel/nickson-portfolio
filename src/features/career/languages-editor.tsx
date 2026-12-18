"use client";

import { useState } from "react";
import { Plus, Save, X } from "lucide-react";
import { uid } from "@/lib/utils";
import { LANGUAGE_LEVELS, type LanguageLevel, type LanguageSkill } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { LocalizedInput } from "@/components/admin/localized-field";
import { SortableList } from "@/components/admin/sortable-list";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveLanguagesAction } from "./actions";

/** The same scale the public site shows, with what each level means. */
const LEVELS: Record<LanguageLevel, string> = {
  elementary: "Elementary: simple everyday phrases",
  "limited-working": "Limited working: routine conversations",
  "professional-working": "Professional working: meetings and documents",
  "full-professional": "Full professional: works fully in it",
  native: "Native or bilingual",
};

/** Spoken languages and how well you speak them. Shown with the skills on the home and About pages. */
export function LanguagesEditor({ initial }: { initial: LanguageSkill[] }) {
  const [items, setItems] = useState(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const { run, pending } = useAdminAction();
  const dirty = JSON.stringify(items) !== saved;
  const update = (id: string, patch: Partial<LanguageSkill>) => setItems((list) => list.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(() => saveLanguagesAction(items), { onSuccess: () => setSaved(JSON.stringify(items)) });
  }

  return (
    <form onSubmit={submit} className="mt-12">
      <h2 className="text-lg font-semibold tracking-tight">Languages</h2>
      <p className="mt-1 text-sm text-muted">Each language with how well you speak it. The order here is the order on the site.</p>

      {items.length > 0 && (
        <SortableList
          items={items}
          onReorder={setItems}
          className="mt-4 space-y-2"
          renderRow={(l, handle) => (
            <div className="flex items-start gap-2 rounded-lg border border-border bg-surface p-3">
              <div className="pt-6">{handle}</div>
              <div className="grid min-w-0 flex-1 gap-x-4 sm:grid-cols-[1fr_16rem]">
                <LocalizedInput idPrefix={`lang-${l.id}`} label="Language" value={l.name} onChange={(name) => update(l.id, { name })} />
                <Field label="Level" htmlFor={`level-${l.id}`}>
                  <select
                    id={`level-${l.id}`}
                    value={l.level}
                    onChange={(e) => update(l.id, { level: e.target.value as LanguageLevel })}
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                  >
                    {[...LANGUAGE_LEVELS].reverse().map((level) => (
                      <option key={level} value={level}>
                        {LEVELS[level]}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${l.name.en || "language"}`} onClick={() => setItems((list) => list.filter((x) => x.id !== l.id))}>
                <X />
              </Button>
            </div>
          )}
        />
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={items.length >= 20}
          onClick={() => setItems((list) => [...list, { id: uid("lang"), name: { en: "", id: "" }, level: "professional-working" }])}
        >
          <Plus />
          Add language
        </Button>
        <div className="flex items-center gap-3">
          <span className="text-[0.8125rem] text-muted" aria-live="polite">
            {dirty ? "Unsaved changes" : ""}
          </span>
          {dirty && (
            <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => setItems(JSON.parse(saved))}>
              Discard
            </Button>
          )}
          <Button type="submit" size="sm" disabled={!dirty || pending} aria-busy={pending} className="relative overflow-hidden aria-busy:disabled:opacity-100">
            {pending && <span aria-hidden className="button-progress absolute inset-0 bg-[color-mix(in_srgb,var(--accent-foreground)_22%,transparent)]" />}
            <Save className="relative" />
            <span className="relative">{pending ? "Saving..." : "Save languages"}</span>
          </Button>
        </div>
      </div>
    </form>
  );
}
