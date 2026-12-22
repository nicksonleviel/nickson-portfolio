"use client";

import { Plus, Trash2 } from "lucide-react";
import { uid } from "@/lib/utils";
import type { Highlight } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { LocalizedInput } from "@/components/admin/localized-field";

/** Short figures or achievements shown as tiles on the project page. */
export function HighlightsEditor({
  highlights,
  onChange,
  errors,
}: {
  highlights: Highlight[];
  onChange: (next: Highlight[]) => void;
  errors: Record<string, string>;
}) {
  const update = (i: number, patch: Partial<Highlight>) => onChange(highlights.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  return (
    <div>
      {highlights.length === 0 && <p className="mb-3 text-sm text-muted">No highlights yet.</p>}
      <ul className="space-y-3">
        {highlights.map((h, i) => (
          <li key={h.id} className="rounded-md border border-border p-3">
            <div className="flex items-start gap-2">
              <Field label="Figure" htmlFor={`hl-${h.id}`} hint="Optional. Short, such as #1 or 4.9" error={errors[`highlights.${i}.value`]} className="flex-1">
                <Input id={`hl-${h.id}`} maxLength={40} value={h.value} onChange={(e) => update(i, { value: e.target.value })} />
              </Field>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mt-6"
                aria-label="Remove highlight"
                onClick={() => onChange(highlights.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            </div>
            <LocalizedInput idPrefix={`hl-label-${h.id}`} label="What it means" value={h.label} onChange={(label) => update(i, { label })} />
          </li>
        ))}
      </ul>
      {highlights.length < 8 && (
        <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => onChange([...highlights, { id: uid("hl"), value: "", label: { en: "", id: "" } }])}>
          <Plus />
          Add highlight
        </Button>
      )}
    </div>
  );
}
