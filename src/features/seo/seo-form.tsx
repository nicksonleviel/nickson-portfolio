"use client";

import { useState } from "react";
import { SEO_PAGES, siteConfigSchema, type SeoPage, type SiteConfig } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { Field, Input } from "@/components/ui/field";
import { FormFooter } from "@/components/admin/form-footer";
import { LocalizedInput } from "@/components/admin/localized-field";
import { MediaPicker } from "@/components/admin/media-picker";
import { SeoFields } from "@/components/admin/seo-fields";
import { FormSection, Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveSeoAction } from "./actions";

type Seo = SiteConfig["seo"];

const PAGE_LABELS: Record<SeoPage, { title: string; path: string }> = {
  home: { title: "Home", path: "/" },
  projects: { title: "Projects", path: "/projects" },
  about: { title: "About", path: "/about" },
  contact: { title: "Contact", path: "/contact" },
  resume: { title: "Resume", path: "/resume" },
};

const seoSchema = siteConfigSchema.shape.seo;

/** Issue paths for one page entry, with the "pages.<page>." prefix removed. */
const forPage = (errors: Record<string, string>, page: SeoPage) =>
  Object.fromEntries(
    Object.entries(errors)
      .filter(([k]) => k.startsWith(`pages.${page}.`))
      .map(([k, v]) => [k.slice(`pages.${page}.`.length), v]),
  );

export function SeoForm({ initial, media }: { initial: Seo; media: MediaAsset[] }) {
  const [seo, setSeo] = useState<Seo>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAdminAction();
  const dirty = JSON.stringify(seo) !== saved;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = seoSchema.safeParse(seo);
    if (!parsed.success) {
      const map: Record<string, string> = {};
      for (const i of parsed.error.issues) map[i.path.join(".")] ??= i.message;
      setErrors(map);
      return;
    }
    setErrors({});
    run(() => saveSeoAction(parsed.data), {
      onSuccess: () => setSaved(JSON.stringify(seo)),
      onError: (r) => r.fieldErrors && setErrors(r.fieldErrors),
    });
  }

  return (
    <form onSubmit={submit} noValidate>
      <Panel className="[&>div]:divide-y [&>div]:divide-border">
        <FormSection title="Site-wide" description="Defaults used by every page that has no override below.">
          <Field label="Title template" htmlFor="seo-template" hint="%s is replaced with the page title." error={errors.titleTemplate}>
            <Input id="seo-template" value={seo.titleTemplate} onChange={(e) => setSeo({ ...seo, titleTemplate: e.target.value })} />
          </Field>
          <LocalizedInput
            idPrefix="seo-desc"
            label="Default description"
            multiline
            rows={3}
            value={seo.description}
            onChange={(description) => setSeo({ ...seo, description })}
            hint="Around 150 characters works best."
          />
          <div className="mt-2">
            <p className="mb-2 text-[0.8125rem] font-medium">Social sharing image</p>
            <MediaPicker assets={media} value={seo.ogImage} onChange={(ogImage) => setSeo({ ...seo, ogImage })} label="Choose image" />
            <p className="mt-2 text-xs text-muted">Shown when a page is shared. 1200 x 630 pixels works best.</p>
          </div>
        </FormSection>
        {SEO_PAGES.map((page) => (
          <FormSection
            key={page}
            title={PAGE_LABELS[page].title}
            description={`Overrides for ${PAGE_LABELS[page].path}. Leave empty to use generated values.`}
          >
            <SeoFields
              idPrefix={`seo-${page}`}
              value={seo.pages[page]}
              onChange={(entry) => setSeo({ ...seo, pages: { ...seo.pages, [page]: entry } })}
              errors={forPage(errors, page)}
            />
          </FormSection>
        ))}
      </Panel>
      <FormFooter dirty={dirty} pending={pending} onReset={() => setSeo(JSON.parse(saved) as Seo)} />
    </form>
  );
}
