"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { siteConfigSchema, type SiteConfig } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { SUGGESTED_PRIVACY_NOTICE } from "@/lib/content/defaults";
import { Field, Input } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { FormFooter } from "@/components/admin/form-footer";
import { LocalizedField } from "@/components/admin/localized-field";
import { FormSection, Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveSettingsAction } from "./actions";

type Values = Pick<SiteConfig, "siteName" | "privacy" | "analyticsEnabled">;
const schema = siteConfigSchema.pick({ siteName: true, privacy: true, analyticsEnabled: true });

export function SettingsForm({ initial }: { initial: Values }) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initial });
  const { register, control, handleSubmit, reset, formState } = form;
  const noticeOn = useWatch({ control, name: "privacy.noticeEnabled" });
  const { run, pending } = useAdminAction();

  return (
    <form noValidate onSubmit={handleSubmit((v) => run(() => saveSettingsAction(v), { onSuccess: () => reset(v) }))}>
      <Panel className="[&>div]:divide-y [&>div]:divide-border">
        <FormSection title="Website" description="Used in the browser title and as the fallback brand when no name is set.">
          <Field label="Website name" htmlFor="siteName" error={formState.errors.siteName?.message}>
            <Input id="siteName" {...register("siteName")} />
          </Field>
          <Field label="Default language" htmlFor="lang" hint="English is the default. Indonesian is available through the language switch.">
            <Input id="lang" value="English" disabled readOnly />
          </Field>
        </FormSection>


        <FormSection title="Analytics and privacy" description="First-party counts only: page views, and visits through your application links. No cookies and no visitor identifiers.">
          <Controller
            control={control}
            name="analyticsEnabled"
            render={({ field }) => (
              <SwitchRow id="analytics" label="Count page views" description="Turn off to stop recording views entirely." checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          <Controller
            control={control}
            name="privacy.noticeEnabled"
            render={({ field }) => (
              <SwitchRow id="privacy-notice" label="Show privacy notice in the footer" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
          {noticeOn && (
            <>
              <LocalizedField form={form} name="privacy.notice" label="Privacy notice" multiline rows={6} hint="Describe exactly what the site records. Aggregate page views are not unique visitors." />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => form.setValue("privacy.notice", { ...SUGGESTED_PRIVACY_NOTICE }, { shouldDirty: true })}
              >
                Insert suggested text (English and Indonesian)
              </Button>
              <p className="pt-2 text-xs text-muted">The suggested text matches how the built-in analytics works. Edit it only if you keep that true.</p>
            </>
          )}
        </FormSection>
      </Panel>
      <FormFooter dirty={formState.isDirty} pending={pending} onReset={() => reset(initial)} />
    </form>
  );
}
