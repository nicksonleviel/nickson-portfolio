"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";
import { uid } from "@/lib/utils";
import { socialName } from "@/lib/i18n/labels";
import { z } from "zod";
import { BADGE_COLORS, languageSkillSchema, profileSchema, SOCIAL_KINDS, type BadgeColor, type Profile } from "@/lib/validation/content";

const BADGE_COLOR_LABELS: Record<BadgeColor, string> = { accent: "Accent", cool: "Secondary highlight", muted: "Neutral" };
import type { MediaAsset } from "@/repositories/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { FormFooter } from "@/components/admin/form-footer";
import { LocalizedField } from "@/components/admin/localized-field";
import { MediaPicker } from "@/components/admin/media-picker";
import { Panel, FormSection } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveProfileAction } from "./actions";

/** The stored schema fills in missing languages for old content. The form always has them (they are edited on the Skills page). */
// The stored schema fills in fields added later (languages, the WeChat ID). The form always has them.
const formSchema = profileSchema.extend({
  languages: z.array(languageSkillSchema).max(20),
  contact: profileSchema.shape.contact.extend({ wechat: z.string().trim().max(40).regex(/^[A-Za-z0-9_-]*$/, "Letters, numbers, - and _ only") }),
});

export function ProfileForm({ initial, media }: { initial: Profile; media: MediaAsset[] }) {
  const form = useForm<Profile>({ resolver: zodResolver(formSchema), defaultValues: initial });
  const { register, control, handleSubmit, reset, formState } = form;
  const social = useFieldArray({ control, name: "social" });
  const badgeOn = useWatch({ control, name: "statusBadge.enabled" });
  const portraitOn = useWatch({ control, name: "showPortrait" });
  const availabilityOn = useWatch({ control, name: "availability.enabled" });
  const { run, pending } = useAdminAction();

  const onSubmit = handleSubmit((values) =>
    run(() => saveProfileAction(values), { onSuccess: () => reset(values) }),
  );

  return (
    <form onSubmit={onSubmit} noValidate>
      <Panel className="divide-y divide-border [&>div]:divide-y [&>div]:divide-border">
        <FormSection title="Identity" description="Shown in the hero, navigation monogram and About page.">
          <Field label="Full name" htmlFor="fullName" error={formState.errors.fullName?.message}>
            <Input id="fullName" autoComplete="name" {...register("fullName")} />
          </Field>
          <LocalizedField form={form} name="title" label="Professional title" hint="Example: iOS Developer" />
          <LocalizedField form={form} name="subtitle" label="Secondary description" multiline rows={2} hint="One line about software engineering and AI experience." />
        </FormSection>

        <FormSection title="Introduction" description="Short hero text and the longer About biography. Separate paragraphs with a blank line.">
          <LocalizedField form={form} name="intro" label="Short introduction" multiline rows={3} />
          <LocalizedField form={form} name="bio" label="Biography" multiline rows={8} />
        </FormSection>

        <FormSection title="Hero" description="Status badge and optional portrait.">
          <Controller
            control={control}
            name="statusBadge.enabled"
            render={({ field }) => (
              <SwitchRow id="badge-enabled" label="Show status badge" description="Remove it entirely by switching this off." checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          {badgeOn && (
            <>
              <LocalizedField form={form} name="statusBadge.text" label="Badge text" hint='Default: "Live now". This is a status label, not a statement about job availability.' />
              <Field label="Badge dot color" htmlFor="badge-color" hint="Uses your theme colors.">
                <Select id="badge-color" className="max-w-xs" {...register("statusBadge.color")}>
                  {BADGE_COLORS.map((c) => (
                    <option key={c} value={c}>
                      {BADGE_COLOR_LABELS[c]}
                    </option>
                  ))}
                </Select>
              </Field>
            </>
          )}
          <Controller
            control={control}
            name="showPortrait"
            render={({ field }) => (
              <SwitchRow id="show-portrait" label="Show portrait" description="Displays inside the hero visual when a portrait is selected." checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          {portraitOn && (
            <Controller
              control={control}
              name="portrait"
              render={({ field }) => <MediaPicker assets={media} value={field.value} onChange={field.onChange} label="Choose portrait" />}
            />
          )}
        </FormSection>

        <FormSection title="Availability" description="Optional and separate from the status badge. Shown in the contact section only when switched on and filled in.">
          <Controller
            control={control}
            name="availability.enabled"
            render={({ field }) => (
              <SwitchRow id="availability-enabled" label="Show availability" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          {availabilityOn && (
            <LocalizedField form={form} name="availability.text" label="Availability text" hint="Write exactly what is true, for example the kind of role and timeframe." />
          )}
        </FormSection>
        <FormSection title="Contact section" description="Optional heading and text above your contact details. Empty uses a plain heading and no text.">
          <LocalizedField form={form} name="contactCta.heading" label="Heading" />
          <LocalizedField form={form} name="contactCta.body" label="Text" multiline rows={3} />
        </FormSection>
        <FormSection title="Contact details" description="Only configured methods appear on the public site.">
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label="Email" htmlFor="email" error={formState.errors.contact?.email?.message}>
              <Input id="email" type="email" autoComplete="email" {...register("contact.email")} />
            </Field>
            <Field
              label="WhatsApp number"
              htmlFor="phone"
              hint="With the country code, such as +62 812 3456 7890. The site links it to a WhatsApp chat."
              error={formState.errors.contact?.phone?.message}
            >
              <Input id="phone" type="tel" autoComplete="tel" {...register("contact.phone")} />
            </Field>
            <Field label="WeChat ID" htmlFor="wechat" hint="Shown with a copy button. WeChat has no web link that opens a chat." error={formState.errors.contact?.wechat?.message}>
              <Input id="wechat" autoComplete="off" spellCheck={false} {...register("contact.wechat")} />
            </Field>
          </div>
          <LocalizedField form={form} name="contact.location" label="Location" hint="Not shown in the Contact section. Still used in the JSON API." />
        </FormSection>

        <FormSection title="Social links" description="Only http(s) links are accepted.">
          <ul className="space-y-3">
            {social.fields.map((f, i) => (
              <li key={f.id} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[9rem_1fr_1.4fr_auto] sm:items-start">
                <Select aria-label="Network" {...register(`social.${i}.kind`)}>
                  {SOCIAL_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {socialName({ kind: k, label: "Other" })}
                    </option>
                  ))}
                </Select>
                <div>
                  <Input aria-label="Account name" placeholder="Account name or handle" aria-invalid={!!formState.errors.social?.[i]?.label} {...register(`social.${i}.label`)} />
                </div>
                <div>
                  <Input aria-label="URL" placeholder="https://" aria-invalid={!!formState.errors.social?.[i]?.url} {...register(`social.${i}.url`)} />
                  {formState.errors.social?.[i]?.url && <p className="pt-1 text-xs text-accent-text">{formState.errors.social[i]?.url?.message}</p>}
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label="Remove link" onClick={() => social.remove(i)}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <Button type="button" variant="secondary" size="sm" className="mt-3" onClick={() => social.append({ id: uid("soc"), kind: "github", label: "", url: "" })}>
            <Plus />
            Add link
          </Button>
        </FormSection>
      </Panel>

      <FormFooter dirty={formState.isDirty} pending={pending} onReset={() => reset(initial)} />
    </form>
  );
}
