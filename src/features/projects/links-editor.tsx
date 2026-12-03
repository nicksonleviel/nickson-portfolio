"use client";

import { Plus, Trash2 } from "lucide-react";
import { uid } from "@/lib/utils";
import type { Project } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { LocalizedInput } from "@/components/admin/localized-field";

type Link = Project["links"][number];

/** External links shown beside the project title (repository, App Store page, demo). */
export function LinksEditor({
  links,
  onChange,
  errors,
}: {
  links: Link[];
  onChange: (next: Link[]) => void;
  errors: Record<string, string>;
}) {
  const update = (i: number, patch: Partial<Link>) => onChange(links.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <div>
      {links.length === 0 && <p className="mb-3 text-sm text-muted">No links yet. Nothing is shown publicly until you add one.</p>}
      <ul className="space-y-3">
        {links.map((l, i) => (
          <li key={l.id} className="rounded-md border border-border p-3">
            <LocalizedInput
              idPrefix={`link-${l.id}`}
              label="Label"
              value={l.label}
              onChange={(label) => update(i, { label })}
            />
            <div className="flex items-start gap-2">
              <Field label="URL" htmlFor={`link-url-${l.id}`} error={errors[`links.${i}.url`]} className="flex-1">
                <Input
                  id={`link-url-${l.id}`}
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={l.url}
                  aria-invalid={!!errors[`links.${i}.url`]}
                  onChange={(e) => update(i, { url: e.target.value.trim() })}
                />
              </Field>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="mt-6"
                aria-label="Remove link"
                onClick={() => onChange(links.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {links.length < 12 && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => onChange([...links, { id: uid("lnk"), label: { en: "", id: "" }, url: "" }])}
        >
          <Plus />
          Add link
        </Button>
      )}
    </div>
  );
}
