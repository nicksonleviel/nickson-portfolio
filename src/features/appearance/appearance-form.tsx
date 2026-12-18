"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { appearanceSchema, hexColor, MODES, PRESETS, type Appearance, type ModeId, type PresetId } from "@/lib/validation/content";
import { DEFAULT_APPEARANCE, PRESET_LABELS, PRESET_TOKENS } from "@/lib/theme/presets";
import { checkContrast, resolveTokens } from "@/lib/theme/derive";
import { themeAttributes } from "@/lib/theme/attributes";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { FormFooter } from "@/components/admin/form-footer";
import { FormSection, Panel } from "@/components/admin/ui";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveAppearanceAction } from "@/features/profile/actions";

function Swatches({ preset, mode }: { preset: PresetId; mode: ModeId }) {
  const t = PRESET_TOKENS[preset][mode];
  return (
    <span aria-hidden className="flex overflow-hidden rounded-sm border border-border-strong">
      {[t.background, t.surface, t.elevated, t.foreground, t.cool, t.accent].map((c, i) => (
        // Index in the key: a preset may reuse one color for several roles (monochrome does).
        <span key={`${i}-${c}`} className="h-7 w-7" style={{ background: c }} />
      ))}
    </span>
  );
}

/** Live preview rendered with the real design tokens under the chosen settings. */
function Preview({ value }: { value: Appearance }) {
  const attrs = themeAttributes(value);
  return (
    <div {...attrs} className="relative isolate overflow-hidden rounded-lg border border-border-strong bg-background p-6 text-foreground">
      <div aria-hidden className="bg-technical bg-technical-grid !h-full" />
      <p className="eyebrow">Preview</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight">Sample heading</p>
      <p className="mt-2 flex items-center gap-3 text-base">
        <span aria-hidden className="h-px w-6 bg-accent" />
        iOS Developer
      </p>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
        Secondary text, <a href="#preview" className="link-underline text-accent-text" onClick={(e) => e.preventDefault()}>an accent link</a> and controls as visitors will see them.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button size="sm" tabIndex={-1}>Primary action</Button>
        <Button size="sm" variant="secondary" tabIndex={-1}>Secondary</Button>
      </div>
      <div className="mt-6 rounded-lg border border-border bg-surface p-4">
        <div className="flex items-center justify-between font-mono text-[0.6875rem] uppercase tracking-wider text-muted">
          <span>iOS Development</span>
          <span>2025</span>
        </div>
        <p className="mt-2 text-sm font-semibold">Sample card</p>
        <div className="mt-3 flex gap-1.5">
          <Badge>Swift</Badge>
          <Badge tone="accent">Accent</Badge>
          <Badge tone="cool">Cool</Badge>
        </div>
      </div>
    </div>
  );
}

export function AppearanceForm({ initial }: { initial: Appearance }) {
  const [value, setValue] = useState<Appearance>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const { run, pending } = useAdminAction();
  const dirty = JSON.stringify(value) !== saved;
  const [hexDraft, setHexDraft] = useState(initial.customAccent ?? "");
  const hexInvalid = hexDraft !== "" && !hexColor.safeParse(hexDraft).success;

  const set = (p: Partial<Appearance>) => setValue((v) => ({ ...v, ...p }));
  const warnings = checkContrast(value);
  const tokens = resolveTokens(value);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = appearanceSchema.safeParse(value);
    if (!parsed.success) return;
    run(() => saveAppearanceAction(parsed.data), { onSuccess: () => setSaved(JSON.stringify(value)) });
  }

  return (
    <form onSubmit={submit} className="grid gap-8 xl:grid-cols-[1fr_22rem]">
      <div>
        <Panel className="[&>div]:divide-y [&>div]:divide-border">
          <FormSection title="Preset" description="Both presets share the same neutral foundation.">
            <div role="radiogroup" aria-label="Appearance preset" className="grid gap-3 sm:grid-cols-2">
              {PRESETS.map((p) => {
                const on = value.preset === p;
                return (
                  <label
                    key={p}
                    className={cn(
                      "relative flex cursor-pointer flex-col gap-3 rounded-lg border p-4 transition-colors duration-[var(--duration-base)] focus-within:ring-2 focus-within:ring-ring/50",
                      on ? "border-accent bg-accent-soft" : "border-border hover:border-border-strong",
                    )}
                  >
                    <input type="radio" name="preset" value={p} checked={on} onChange={() => set({ preset: p })} className="sr-only" />
                    <Swatches preset={p} mode={value.mode} />
                    <span>
                      <span className="flex items-center gap-2 text-sm font-medium">
                        {PRESET_LABELS[p].name}
                        {p === "emerald" && <Badge>Default</Badge>}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-muted">{PRESET_LABELS[p].description}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </FormSection>

          <FormSection title="Color mode" description="Default mode for visitors.">
            <div role="radiogroup" aria-label="Color mode" className="inline-flex rounded-md border border-border p-1">
              {MODES.map((m) => (
                <label key={m} className={cn("relative cursor-pointer rounded-sm px-5 py-2 text-sm capitalize transition-colors focus-within:ring-2 focus-within:ring-ring/50", value.mode === m ? "bg-elevated text-foreground" : "text-muted hover:text-foreground")}>
                  <input type="radio" name="mode" value={m} checked={value.mode === m} onChange={() => set({ mode: m })} className="sr-only" />
                  {m}
                </label>
              ))}
            </div>
            <SwitchRow
              id="visitor-toggle"
              label="Let visitors switch light and dark"
              description="Shows a toggle in the navigation. A visitor's choice stays in their own browser."
              checked={value.allowVisitorToggle}
              onCheckedChange={(allowVisitorToggle) => set({ allowVisitorToggle })}
            />
            <SwitchRow
              id="show-indonesian"
              label="Offer the Indonesian version"
              description="Shows the EN / ID switch in the navigation. When off, Indonesian pages send visitors to the English home page and are left out of search results."
              checked={value.showIndonesian}
              onCheckedChange={(showIndonesian) => set({ showIndonesian })}
            />
          </FormSection>

          <FormSection title="Accent color" description="Override the preset accent. Hover and text variants are derived and checked for contrast.">
            <div className="flex flex-wrap items-start gap-3">
              <Field label="Custom accent" htmlFor="accent-hex" error={hexInvalid ? "Use a 6-digit HEX value such as #DC343B" : undefined}>
                <div className="flex gap-2">
                  <input
                    type="color"
                    aria-label="Pick accent color"
                    value={value.customAccent ?? tokens.accent}
                    onChange={(e) => {
                      setHexDraft(e.target.value);
                      set({ customAccent: e.target.value });
                    }}
                    className="h-11 w-14 cursor-pointer rounded-md border border-border-strong bg-background p-1"
                  />
                  <Input
                    id="accent-hex"
                    value={hexDraft}
                    placeholder={tokens.accent}
                    maxLength={7}
                    aria-invalid={hexInvalid}
                    className="w-32 font-mono"
                    onChange={(e) => {
                      const v = e.target.value.trim();
                      setHexDraft(v);
                      if (hexColor.safeParse(v).success) set({ customAccent: v.toLowerCase() });
                      else if (v === "") set({ customAccent: null });
                    }}
                  />
                </div>
              </Field>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-7"
                onClick={() => {
                  setHexDraft("");
                  setValue({ ...DEFAULT_APPEARANCE });
                }}
              >
                <RotateCcw />
                Restore defaults
              </Button>
            </div>

            <div aria-live="polite" className="mt-1">
              {warnings.length === 0 ? (
                <p className="flex items-center gap-2 text-[0.8125rem] text-muted">
                  <CheckCircle2 className="size-4 text-cool" aria-hidden />
                  All checked color pairs meet WCAG AA.
                </p>
              ) : (
                <ul className="space-y-1.5 rounded-md border border-accent bg-accent-soft p-3">
                  {warnings.map((w) => (
                    <li key={w.id} className="flex items-start gap-2 text-[0.8125rem]">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-accent-text" aria-hidden />
                      {w.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </FormSection>

          <FormSection title="Background and motion">
            <SwitchRow id="grid" label="Background grid" description="A fine technical grid behind the top of each page." checked={value.grid} onCheckedChange={(grid) => set({ grid })} />
            <SwitchRow id="texture" label="Grain texture" description="A very light noise overlay." checked={value.texture} onCheckedChange={(texture) => set({ texture })} />
            <div className="grid gap-x-4 pt-2 sm:grid-cols-2">
              <Field label="Animation intensity" htmlFor="motion" hint="Visitors who prefer reduced motion always get minimal animation.">
                <Select id="motion" value={value.motion} onChange={(e) => set({ motion: e.target.value as Appearance["motion"] })}>
                  <option value="off">Off (no reveals or decorative motion)</option>
                  <option value="subtle">Subtle</option>
                  <option value="normal">Normal (longer, more visible)</option>
                </Select>
              </Field>
              <Field label="Hero visual" htmlFor="hero-visual" hint="The phone is for the home page. The About page keeps the illustration and your portrait.">
                <Select id="hero-visual" value={value.heroVisual === "grid" ? "nodes" : value.heroVisual} onChange={(e) => set({ heroVisual: e.target.value as Appearance["heroVisual"] })}>
                  <option value="phone">Interactive phone (your projects as apps)</option>
                  <option value="nodes">Technical illustration</option>
                  <option value="none">None</option>
                </Select>
              </Field>
            </div>
          </FormSection>
        </Panel>

        <FormFooter dirty={dirty} pending={pending || hexInvalid} onReset={() => { setValue(JSON.parse(saved)); setHexDraft(JSON.parse(saved).customAccent ?? ""); }} />
      </div>

      <aside aria-label="Theme preview" className="xl:sticky xl:top-24 xl:self-start">
        <p className="mb-3 text-[0.8125rem] font-medium">Live preview</p>
        <Preview value={value} />
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Appearance is part of the draft. Use <strong className="font-medium text-foreground">Preview</strong> in the header to see it across the whole site before publishing.
        </p>
      </aside>
    </form>
  );
}
