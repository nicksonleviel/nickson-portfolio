"use client";

import type { SeoEntry } from "@/lib/validation/content";
import { Field, Input } from "@/components/ui/field";
import { LocalizedInput } from "./localized-field";

/** Title, description and canonical URL override. Empty values fall back to generated metadata. */
export function SeoFields({
  idPrefix,
  value,
  onChange,
  errors = {},
  titleHint = "Leave empty to use the generated title.",
}: {
  idPrefix: string;
  value: SeoEntry;
  onChange: (next: SeoEntry) => void;
  errors?: Record<string, string>;
  titleHint?: string;
}) {
  return (
    <div>
      <LocalizedInput
        idPrefix={`${idPrefix}-title`}
        label="Search title"
        value={value.title}
        onChange={(title) => onChange({ ...value, title })}
        hint={titleHint}
        error={errors["title.en"]}
      />
      <LocalizedInput
        idPrefix={`${idPrefix}-desc`}
        label="Search description"
        multiline
        rows={3}
        value={value.description}
        onChange={(description) => onChange({ ...value, description })}
        hint="Around 150 characters works best."
        error={errors["description.en"]}
      />
      <Field
        label="Canonical URL"
        htmlFor={`${idPrefix}-canonical`}
        hint="Optional. Only set this when the page's preferred address differs from its own URL."
        error={errors.canonicalUrl}
      >
        <Input
          id={`${idPrefix}-canonical`}
          type="url"
          inputMode="url"
          placeholder="https://"
          value={value.canonicalUrl}
          aria-invalid={!!errors.canonicalUrl}
          onChange={(e) => onChange({ ...value, canonicalUrl: e.target.value.trim() })}
        />
      </Field>
    </div>
  );
}
