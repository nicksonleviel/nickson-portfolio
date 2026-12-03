"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { uid } from "@/lib/utils";
import { employmentLabel } from "@/lib/i18n/labels";
import {
  EMPLOYMENT_TYPES,
  educationSchema,
  experienceSchema,
  type Education,
  type Experience,
} from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { LocalizedField } from "@/components/admin/localized-field";
import { TagInput } from "@/components/admin/tag-input";
import {
  deleteEducationAction,
  deleteExperienceAction,
  reorderEducationAction,
  reorderExperienceAction,
  saveEducationAction,
  saveExperienceAction,
} from "./actions";
import { EntryManager, type EntryFormProps } from "./entry-manager";

/* The form edits endDate as a string ("" when empty); it is mapped back to null on submit. */
const dateRule = (v: { current: boolean; endDate: string }, ctx: z.RefinementCtx) => {
  if (!v.current && !/^\d{4}-(0[1-9]|1[0-2])$/.test(v.endDate)) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "Choose an end date, or mark it as current" });
  }
};
const experienceForm = experienceSchema.extend({ endDate: z.string() }).superRefine(dateRule);
const educationForm = educationSchema.extend({ endDate: z.string() }).superRefine(dateRule);
type ExperienceForm = z.infer<typeof experienceForm>;
type EducationForm = z.infer<typeof educationForm>;

function Actions({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  return (
    <div className="mt-4 flex justify-end gap-2 border-t border-border pt-4">
      <Button type="button" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save to draft"}
      </Button>
    </div>
  );
}

function ExperienceFormView({ initial, pending, onSubmit, onCancel }: EntryFormProps<Experience>) {
  const form = useForm<ExperienceForm>({
    resolver: zodResolver(experienceForm),
    defaultValues: { ...initial, endDate: initial.endDate ?? "" },
  });
  const { register, control, handleSubmit, formState } = form;
  const isCurrent = useWatch({ control, name: "current" });
  const e = formState.errors;

  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => onSubmit({ ...v, endDate: v.current ? null : v.endDate }))}
    >
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Organization" htmlFor="org" error={e.organization?.message}>
          <Input id="org" {...register("organization")} />
        </Field>
        <Field label="Employment type" htmlFor="etype">
          <Select id="etype" {...register("employmentType")}>
            {EMPLOYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {employmentLabel(t, "en")}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <LocalizedField form={form} name="role" label="Job title" />
      <LocalizedField form={form} name="location" label="Location" hint="Optional" />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Start" htmlFor="start" error={e.startDate?.message} hint="YYYY-MM">
          <Input id="start" type="month" {...register("startDate")} />
        </Field>
        <Field label="End" htmlFor="end" error={e.endDate?.message} hint={isCurrent ? "Current role" : "YYYY-MM"}>
          <Input id="end" type="month" disabled={isCurrent} {...register("endDate")} />
        </Field>
      </div>
      <Controller control={control} name="current" render={({ field }) => <SwitchRow id="current" label="I currently work here" checked={field.value} onCheckedChange={field.onChange} />} />
      <LocalizedField form={form} name="description" label="Description" multiline rows={4} hint="One line per bullet point." />
      <Field label="Technologies" htmlFor="etech">
        <Controller control={control} name="technologies" render={({ field }) => <TagInput id="etech" value={field.value} onChange={field.onChange} />} />
      </Field>
      <Controller control={control} name="showOnHome" render={({ field }) => <SwitchRow id="home" label="Show on homepage" description="The About page always lists every entry." checked={field.value} onCheckedChange={field.onChange} />} />
      <Actions pending={pending} onCancel={onCancel} />
    </form>
  );
}

function EducationFormView({ initial, pending, onSubmit, onCancel }: EntryFormProps<Education>) {
  const form = useForm<EducationForm>({
    resolver: zodResolver(educationForm),
    defaultValues: { ...initial, endDate: initial.endDate ?? "" },
  });
  const { register, control, handleSubmit, formState } = form;
  const isCurrent = useWatch({ control, name: "current" });
  const e = formState.errors;

  return (
    <form noValidate onSubmit={handleSubmit((v) => onSubmit({ ...v, endDate: v.current ? null : v.endDate }))}>
      <Field label="Institution" htmlFor="inst" error={e.institution?.message}>
        <Input id="inst" {...register("institution")} />
      </Field>
      <LocalizedField form={form} name="degree" label="Degree / program" />
      <LocalizedField form={form} name="field" label="Field of study" />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Start" htmlFor="estart" error={e.startDate?.message} hint="YYYY-MM">
          <Input id="estart" type="month" {...register("startDate")} />
        </Field>
        <Field label="End" htmlFor="eend" error={e.endDate?.message} hint={isCurrent ? "Ongoing" : "YYYY-MM"}>
          <Input id="eend" type="month" disabled={isCurrent} {...register("endDate")} />
        </Field>
      </div>
      <Controller control={control} name="current" render={({ field }) => <SwitchRow id="ecurrent" label="Currently studying" checked={field.value} onCheckedChange={field.onChange} />} />
      <LocalizedField form={form} name="description" label="Description" multiline rows={3} />
      <LocalizedField form={form} name="achievements" label="Achievements" multiline rows={3} hint="Optional. One per line." />
      <Controller control={control} name="showOnHome" render={({ field }) => <SwitchRow id="ehome" label="Show on homepage" checked={field.value} onCheckedChange={field.onChange} />} />
      <Actions pending={pending} onCancel={onCancel} />
    </form>
  );
}

const empty = { en: "", id: "" };

export function ExperienceManager({ entries }: { entries: Experience[] }) {
  return (
    <EntryManager<Experience>
      entries={entries}
      noun="experience"
      blank={() => ({
        id: uid("exp"),
        organization: "",
        role: empty,
        employmentType: "internship",
        location: empty,
        startDate: "",
        endDate: null,
        current: false,
        description: empty,
        technologies: [],
        showOnHome: true,
        order: entries.length,
      })}
      title={(e) => e.role.en || e.organization}
      subtitle={(e) => `${e.organization} / ${e.startDate || "?"} - ${e.current ? "Present" : (e.endDate ?? "?")}`}
      Form={ExperienceFormView}
      save={saveExperienceAction}
      remove={(id) => deleteExperienceAction({ id })}
      reorder={reorderExperienceAction}
    />
  );
}

export function EducationManager({ entries }: { entries: Education[] }) {
  return (
    <EntryManager<Education>
      entries={entries}
      noun="education"
      blank={() => ({
        id: uid("edu"),
        institution: "",
        degree: empty,
        field: empty,
        startDate: "",
        endDate: null,
        current: false,
        description: empty,
        achievements: empty,
        showOnHome: true,
        order: entries.length,
      })}
      title={(e) => [e.degree.en, e.field.en].filter(Boolean).join(", ") || e.institution}
      subtitle={(e) => `${e.institution} / ${e.startDate || "?"} - ${e.current ? "Present" : (e.endDate ?? "?")}`}
      Form={EducationFormView}
      save={saveEducationAction}
      remove={(id) => deleteEducationAction({ id })}
      reorder={reorderEducationAction}
    />
  );
}
