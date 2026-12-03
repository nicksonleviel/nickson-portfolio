"use client";

import { get, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import type { LocalizedText } from "@/lib/validation/content";
import { Field, Input, Textarea } from "@/components/ui/field";

/** English + Indonesian pair bound to react-hook-form. Empty Indonesian falls back to English. */
export function LocalizedField<T extends FieldValues>({
  form,
  name,
  label,
  multiline = false,
  rows = 4,
  hint,
  placeholder,
}: {
  form: UseFormReturn<T>;
  name: string;
  label: string;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  placeholder?: string;
}) {
  const { register, formState } = form;
  const en = `${name}.en` as Path<T>;
  const id = `${name}.id` as Path<T>;
  const Control = multiline ? Textarea : Input;
  const errEn = (get(formState.errors, en) as { message?: string } | undefined)?.message;
  const errId = (get(formState.errors, id) as { message?: string } | undefined)?.message;

  return (
    <div className="grid gap-x-4 md:grid-cols-2">
      <Field label={label} badge="EN" htmlFor={`f-${en}`} error={errEn} hint={hint}>
        <Control
          id={`f-${en}`}
          aria-label={`${label} (English)`}
          aria-invalid={!!errEn}
          placeholder={placeholder}
          {...(multiline ? { rows } : {})}
          {...register(en)}
        />
      </Field>
      <Field label={label} badge="ID" htmlFor={`f-${id}`} error={errId} hint="Empty falls back to English">
        <Control
          id={`f-${id}`}
          aria-label={`${label} (Indonesian)`}
          aria-invalid={!!errId}
          {...(multiline ? { rows } : {})}
          {...register(id)}
        />
      </Field>
    </div>
  );
}

/** State-bound variant for nested editors that do not use react-hook-form. */
export function LocalizedInput({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  error,
  hint,
  idPrefix,
}: {
  label: string;
  value: LocalizedText;
  onChange: (v: LocalizedText) => void;
  multiline?: boolean;
  rows?: number;
  error?: string;
  hint?: string;
  idPrefix: string;
}) {
  const Control = multiline ? Textarea : Input;
  return (
    <div className="grid gap-x-4 md:grid-cols-2">
      <Field label={label} badge="EN" htmlFor={`${idPrefix}-en`} error={error} hint={hint}>
        <Control
          id={`${idPrefix}-en`}
          aria-label={`${label} (English)`}
          aria-invalid={!!error}
          value={value.en}
          {...(multiline ? { rows } : {})}
          onChange={(e) => onChange({ ...value, en: e.target.value })}
        />
      </Field>
      <Field label={label} badge="ID" htmlFor={`${idPrefix}-id`} hint="Empty falls back to English">
        <Control
          id={`${idPrefix}-id`}
          aria-label={`${label} (Indonesian)`}
          value={value.id}
          {...(multiline ? { rows } : {})}
          onChange={(e) => onChange({ ...value, id: e.target.value })}
        />
      </Field>
    </div>
  );
}
