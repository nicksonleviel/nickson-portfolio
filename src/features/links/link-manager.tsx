"use client";

import { useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Locale } from "@/lib/validation/content";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { EmptyAdminState, Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { createLinkAction, deleteLinkAction } from "./actions";

export type LinkRow = {
  code: string;
  label: string;
  url: string;
  /** Null for the normal site. */
  focusName: string | null;
  focusMissing: boolean;
  created: string;
  visits: number;
  lastVisit: string | null;
  projects: { slug: string; title: string; views: number }[];
};

const BLANK = { label: "", code: "", focus: "", locale: "en" as Locale };

async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied");
  } catch {
    toast.error("Could not copy. Select the link and copy it yourself.");
  }
}

export function LinkManager({ links, focuses }: { links: LinkRow[]; focuses: { id: string; name: string }[] }) {
  const [form, setForm] = useState(BLANK);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAdminAction();
  const set = (patch: Partial<typeof BLANK>) => setForm((f) => ({ ...f, ...patch }));

  function create(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    run(() => createLinkAction({ ...form, code: form.code.trim().toLowerCase() }), {
      success: "Link created",
      // Language and focus stay, for the next application of the same kind.
      onSuccess: () => set({ label: "", code: "" }),
      onError: (r) => setErrors(r.fieldErrors ?? {}),
    });
  }

  return (
    <>
      <Panel title="New link">
        <form onSubmit={create} noValidate>
          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
            <Field label="Name" htmlFor="link-label" error={errors.label} hint="Only you see this, such as the company and role.">
              <Input id="link-label" maxLength={80} value={form.label} aria-invalid={!!errors.label} onChange={(e) => set({ label: e.target.value })} />
            </Field>
            <Field label="Link code" htmlFor="link-code" badge="Optional" error={errors.code} hint="Visitors can see it, so avoid company names. Empty makes a random one.">
              <Input id="link-code" maxLength={40} autoCapitalize="none" value={form.code} aria-invalid={!!errors.code} onChange={(e) => set({ code: e.target.value })} />
            </Field>
            <Field label="Focus" htmlFor="link-focus" error={errors.focus}>
              <Select id="link-focus" value={form.focus} onChange={(e) => set({ focus: e.target.value })}>
                <option value="">None, the normal site</option>
                {focuses.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Language" htmlFor="link-locale">
              <Select id="link-locale" value={form.locale} onChange={(e) => set({ locale: e.target.value as Locale })}>
                <option value="en">English</option>
                <option value="id">Indonesian</option>
              </Select>
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={pending || !form.label.trim()}>
              <Plus />
              Create link
            </Button>
          </div>
        </form>
      </Panel>

      <h2 className="mb-4 mt-10 text-[0.9375rem] font-semibold tracking-tight">Your links</h2>
      {links.length === 0 ? (
        <EmptyAdminState title="No links yet" body="Create one for each application, and send that link instead of the plain address." />
      ) : (
        <ul className="space-y-4">
          {links.map((l) => (
            <li key={l.code} aria-label={l.label} className="rounded-xl border border-border bg-surface p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-semibold">{l.label}</h3>
                  <p className="mt-1 text-xs text-muted">
                    {l.focusName ?? "Normal site"}, created {l.created}
                  </p>
                </div>
                <ConfirmDialog
                  destructive
                  title="Delete link?"
                  description={`The counts for "${l.label}" are deleted too. The address keeps opening your site, but visits through it are no longer counted here. This cannot be undone.`}
                  confirmLabel="Delete"
                  pending={pending}
                  onConfirm={() => run(() => deleteLinkAction({ code: l.code }), { success: "Link deleted" })}
                  trigger={(open) => (
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Delete ${l.label}`} onClick={open}>
                      <Trash2 />
                    </Button>
                  )}
                />
              </div>

              <div className="mt-3 flex items-center gap-2">
                <code className="min-w-0 flex-1 select-all break-all rounded-md bg-elevated px-3 py-2 font-mono text-xs">{l.url}</code>
                <Button type="button" variant="secondary" size="sm" aria-label={`Copy link for ${l.label}`} onClick={() => copy(l.url)}>
                  <Copy />
                  Copy
                </Button>
              </div>
              {l.focusMissing && <p className="mt-2 text-xs text-accent-text">This focus is not published, so the link shows the normal site.</p>}

              <p className="mt-4 text-sm">
                {l.visits === 0 ? (
                  <span className="text-muted">Not opened yet</span>
                ) : (
                  <>
                    {l.visits} {l.visits === 1 ? "visit" : "visits"}
                    {l.lastVisit && <span className="text-muted">, last on {l.lastVisit}</span>}
                  </>
                )}
              </p>
              {l.projects.length > 0 && (
                <ul aria-label="Projects opened" className="mt-2 space-y-1 text-[0.8125rem] text-muted">
                  {l.projects.map((p) => (
                    <li key={p.slug} className="flex justify-between gap-3">
                      <span className="truncate">{p.title}</span>
                      <span className="font-mono text-xs">{p.views}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
