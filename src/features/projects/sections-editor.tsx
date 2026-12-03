"use client";

import { useState } from "react";
import { ChevronDown, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { uid, cn } from "@/lib/utils";
import { BLOCK_TYPES, SECTION_KINDS, type Section, type SectionKind } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { loadMessages } from "@/i18n/messages";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { LocalizedInput } from "@/components/admin/localized-field";
import { SortableList } from "@/components/admin/sortable-list";
import { BLOCK_LABELS, BlockEditor, newBlock } from "./block-editor";

const KIND_LABEL: Record<SectionKind, string> = {
  overview: "Project overview",
  problem: "Problem / objective",
  role: "My role and contributions",
  stack: "Technical stack",
  architecture: "Architecture and implementation",
  challenges: "Challenges and solutions",
  results: "Results and learnings",
  media: "Screenshots and demonstrations",
  links: "Relevant links",
  custom: "Custom section",
};

function newSection(kind: SectionKind): Section {
  const en = loadMessages("en").projects.sections;
  const id = loadMessages("id").projects.sections;
  return {
    id: uid("sec"),
    kind,
    title: { en: en[kind], id: id[kind] },
    hidden: false,
    blocks: [],
  };
}

export function SectionsEditor({
  sections,
  onChange,
  media,
}: {
  sections: Section[];
  onChange: (s: Section[]) => void;
  media: MediaAsset[];
}) {
  const [open, setOpen] = useState<string | null>(sections[0]?.id ?? null);
  const [kind, setKind] = useState<SectionKind>("overview");

  const update = (id: string, patch: Partial<Section>) => onChange(sections.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  return (
    <div>
      {sections.length === 0 ? (
        <p className="rounded-md border border-dashed border-border-strong p-8 text-center text-sm text-muted">
          No sections yet. Add the sections this case study needs. Sections without content stay hidden from visitors.
        </p>
      ) : (
        <SortableList
          items={sections}
          onReorder={onChange}
          renderRow={(s, handle) => {
            const expanded = open === s.id;
            return (
              <div className={cn("rounded-lg border bg-surface", expanded ? "border-border-strong" : "border-border")}>
                <div className="flex items-center gap-2 p-2.5">
                  {handle}
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : s.id)}
                    aria-expanded={expanded}
                    className="flex min-h-9 min-w-0 flex-1 items-center gap-3 rounded-md px-1 text-left"
                  >
                    <span className="truncate text-sm font-medium">{s.title.en || KIND_LABEL[s.kind]}</span>
                    <Badge>{s.blocks.length} block{s.blocks.length === 1 ? "" : "s"}</Badge>
                    {s.hidden && <Badge tone="accent">Hidden</Badge>}
                    <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted transition-transform duration-[var(--duration-base)]", expanded && "rotate-180")} aria-hidden />
                  </button>
                  <Button variant="ghost" size="icon-sm" aria-label={s.hidden ? "Show section" : "Hide section"} onClick={() => update(s.id, { hidden: !s.hidden })}>
                    {s.hidden ? <EyeOff /> : <Eye />}
                  </Button>
                  <ConfirmDialog
                    destructive
                    title="Remove section?"
                    description={`"${s.title.en || KIND_LABEL[s.kind]}" and all of its content will be removed from this editor. Nothing changes until you save the project.`}
                    confirmLabel="Remove"
                    onConfirm={() => onChange(sections.filter((x) => x.id !== s.id))}
                    trigger={(openDialog) => (
                      <Button variant="ghost" size="icon-sm" aria-label="Remove section" onClick={openDialog}>
                        <Trash2 />
                      </Button>
                    )}
                  />
                </div>

                {expanded && (
                  <div className="space-y-5 border-t border-border p-4">
                    <LocalizedInput idPrefix={`${s.id}-title`} label="Section title" value={s.title} onChange={(title) => update(s.id, { title })} />

                    <div className="space-y-3">
                      {s.blocks.map((b, bi) => (
                        <BlockEditor
                          key={b.id}
                          block={b}
                          media={media}
                          canMoveUp={bi > 0}
                          canMoveDown={bi < s.blocks.length - 1}
                          onChange={(nb) => update(s.id, { blocks: s.blocks.map((x) => (x.id === b.id ? nb : x)) })}
                          onRemove={() => update(s.id, { blocks: s.blocks.filter((x) => x.id !== b.id) })}
                          onMove={(dir) => {
                            const next = [...s.blocks];
                            [next[bi], next[bi + dir]] = [next[bi + dir], next[bi]];
                            update(s.id, { blocks: next });
                          }}
                        />
                      ))}
                    </div>

                    <div>
                      <p className="mb-2 font-mono text-[0.6875rem] uppercase tracking-wider text-muted">Add content</p>
                      <div className="flex flex-wrap gap-2">
                        {BLOCK_TYPES.map((t) => (
                          <Button key={t} variant="secondary" size="sm" onClick={() => update(s.id, { blocks: [...s.blocks, newBlock(t)] })}>
                            <Plus />
                            {BLOCK_LABELS[t]}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          }}
        />
      )}

      <div className="mt-5 flex flex-wrap items-end gap-3 rounded-lg border border-border bg-surface p-4">
        <Field label="Add section" htmlFor="new-section-kind" className="min-w-56 flex-1">
          <Select id="new-section-kind" value={kind} onChange={(e) => setKind(e.target.value as SectionKind)}>
            {SECTION_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Button
          className="mb-5"
          onClick={() => {
            const s = newSection(kind);
            onChange([...sections, s]);
            setOpen(s.id);
          }}
        >
          <Plus />
          Add section
        </Button>
      </div>
    </div>
  );
}
