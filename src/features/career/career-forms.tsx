"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { createContext, useContext } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { uid } from "@/lib/utils";
import { employmentLabel } from "@/lib/i18n/labels";
import {
  CERTIFICATION_KINDS,
  EMPLOYMENT_TYPES,
  certificationSchema,
  educationSchema,
  experienceSchema,
  type Certification,
  type Education,
  type Experience,
} from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { LocalizedField } from "@/components/admin/localized-field";
import { TagInput } from "@/components/admin/tag-input";
import {
  deleteCertificationAction,
  deleteEducationAction,
  deleteExperienceAction,
  reorderCertificationsAction,
  reorderEducationAction,
  reorderExperienceAction,
  saveCertificationAction,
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

const KIND_NAMES: Record<Certification["kind"], string> = { certification: "Certification", award: "Award" };

/** The media library, for the certificate picker inside the dialog. */
const Assets = createContext<MediaAsset[]>([]);

function CertificationFormView({ initial, pending, onSubmit, onCancel }: EntryFormProps<Certification>) {
  const assets = useContext(Assets);
  const form = useForm<Certification>({ resolver: zodResolver(certificationSchema), defaultValues: initial });
  const { register, control, handleSubmit, formState, setValue } = form;
  const image = useWatch({ control, name: "image" });
  const e = formState.errors;

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <Field label="Type" htmlFor="ckind">
        <Select id="ckind" {...register("kind")}>
          {CERTIFICATION_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_NAMES[k]}
            </option>
          ))}
        </Select>
      </Field>
      <LocalizedField form={form} name="title" label="Title" />
      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field label="Issuer" htmlFor="cissuer" error={e.issuer?.message}>
          <Input id="cissuer" {...register("issuer")} />
        </Field>
        <Field label="Date received" htmlFor="cdate" error={e.date?.message} hint="YYYY-MM">
          <Input id="cdate" type="month" {...register("date")} />
        </Field>
      </div>
      <Field label="Verification link" htmlFor="curl" error={e.url?.message} hint="Optional. A https:// page where the credential can be checked.">
        <Input id="curl" type="url" inputMode="url" placeholder="https://" {...register("url")} />
      </Field>

      <div className="rounded-md border border-border p-3">
        <p className="mb-2 text-[0.8125rem] font-medium">Certificate image (optional)</p>
        <Controller
          control={control}
          name="image"
          render={({ field }) => (
            <MediaPicker
              assets={assets}
              value={field.value}
              onChange={(next) => {
                // A different picture has to be checked again. A new description is the same picture.
                if (next?.id !== field.value?.id) setValue("imageChecked", false);
                field.onChange(next);
              }}
            />
          )}
        />
        {image && (
          <div className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted">
            <p className="font-medium text-foreground">Before you publish it, look at the picture for:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>ID, student, passport or certificate serial numbers</li>
              <li>QR codes or barcodes that open a personal record</li>
              <li>Signatures, date of birth, home address or phone number</li>
              <li>Other people&apos;s names, and anything the issuer says not to share</li>
            </ul>
            <p className="mt-2">
              Cover or crop those first, then upload the edited copy. Anyone can download a published image, and removing it here does not delete it from the media library.
            </p>
            <Controller
              control={control}
              name="imageChecked"
              render={({ field }) => <SwitchRow id="cchecked" label="I checked this image and it is safe to make public" checked={field.value} onCheckedChange={field.onChange} />}
            />
            {e.imageChecked && (
              <p role="alert" className="text-accent-text">
                {e.imageChecked.message}
              </p>
            )}
          </div>
        )}
      </div>

      <Controller control={control} name="showOnHome" render={({ field }) => <SwitchRow id="chome" label="Show on homepage" description="The About page always lists every entry." checked={field.value} onCheckedChange={field.onChange} />} />
      <Actions pending={pending} onCancel={onCancel} />
    </form>
  );
}

export function CertificationManager({ entries, assets }: { entries: Certification[]; assets: MediaAsset[] }) {
  return (
    <Assets value={assets}>
      <EntryManager<Certification>
        entries={entries}
        noun="certification or award"
        blank={() => ({
          id: uid("crt"),
          kind: "certification",
          title: empty,
          issuer: "",
          date: "",
          url: "",
          image: null,
          imageChecked: false,
          showOnHome: true,
          order: entries.length,
        })}
        title={(c) => c.title.en}
        subtitle={(c) => `${KIND_NAMES[c.kind]} / ${c.issuer} / ${c.date}`}
        Form={CertificationFormView}
        save={saveCertificationAction}
        remove={(id) => deleteCertificationAction({ id })}
        reorder={reorderCertificationsAction}
      />
    </Assets>
  );
}
