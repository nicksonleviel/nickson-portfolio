"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { uid } from "@/lib/utils";
import type { Block, BlockType, MediaRef } from "@/lib/validation/content";
import type { MediaAsset } from "@/repositories/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LocalizedInput } from "@/components/admin/localized-field";
import { MediaPicker } from "@/components/admin/media-picker";
import { RichEditor } from "@/components/admin/rich-editor";

export const BLOCK_LABELS: Record<BlockType, string> = {
  richText: "Text",
  code: "Code snippet",
  metrics: "Metrics",
  links: "Links",
  image: "Image",
  gallery: "Image gallery",
  video: "Video",
};

export function newBlock(type: BlockType): Block {
  const id = uid("blk");
  const empty = { en: "", id: "" };
  switch (type) {
    case "richText":
      return { id, type, content: { en: null, id: null } };
    case "code":
      return { id, type, language: "swift", code: "", caption: empty };
    case "metrics":
      return { id, type, items: [{ id: uid("m"), value: "", label: empty }] };
    case "links":
      return { id, type, items: [{ id: uid("l"), label: empty, url: "" }] };
    case "image":
      return { id, type, media: null, caption: empty };
    case "gallery":
      return { id, type, items: [] };
    case "video":
      return { id, type, media: null, caption: empty };
  }
}

export function BlockEditor({
  block,
  onChange,
  onMove,
  onRemove,
  media,
  canMoveUp,
  canMoveDown,
}: {
  block: Block;
  onChange: (b: Block) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  media: MediaAsset[];
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  return (
    <div className="rounded-md border border-border bg-background">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-1.5">
        <p className="font-mono text-[0.6875rem] uppercase tracking-wider text-muted">{BLOCK_LABELS[block.type]}</p>
        <div className="flex items-center">
          <Button variant="ghost" size="icon-sm" aria-label="Move block up" disabled={!canMoveUp} onClick={() => onMove(-1)}>
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Move block down" disabled={!canMoveDown} onClick={() => onMove(1)}>
            <ArrowDown />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Remove block" onClick={onRemove}>
            <Trash2 />
          </Button>
        </div>
      </div>
      <div className="p-3 sm:p-4">
        <BlockFields block={block} onChange={onChange} media={media} />
      </div>
    </div>
  );
}

function BlockFields({ block, onChange, media }: { block: Block; onChange: (b: Block) => void; media: MediaAsset[] }) {
  switch (block.type) {
    case "richText":
      return (
        <Tabs defaultValue="en">
          <TabsList>
            <TabsTrigger value="en">English</TabsTrigger>
            <TabsTrigger value="id">Indonesian</TabsTrigger>
          </TabsList>
          {(["en", "id"] as const).map((l) => (
            <TabsContent key={l} value={l}>
              <RichEditor
                key={`${block.id}-${l}`}
                label={`Rich text (${l === "en" ? "English" : "Indonesian"})`}
                value={block.content[l]}
                onChange={(doc) => onChange({ ...block, content: { ...block.content, [l]: doc } })}
              />
              {l === "id" && <p className="mt-2 text-xs text-muted">Empty falls back to the English text.</p>}
            </TabsContent>
          ))}
        </Tabs>
      );

    case "code":
      return (
        <div className="space-y-1">
          <div className="grid gap-x-4 sm:grid-cols-[12rem_1fr]">
            <Field label="Language" htmlFor={`${block.id}-lang`}>
              <Input id={`${block.id}-lang`} value={block.language} maxLength={30} onChange={(e) => onChange({ ...block, language: e.target.value })} />
            </Field>
          </div>
          <Field label="Code" htmlFor={`${block.id}-code`}>
            <Textarea
              id={`${block.id}-code`}
              rows={8}
              spellCheck={false}
              className="font-mono text-[0.8125rem]"
              value={block.code}
              onChange={(e) => onChange({ ...block, code: e.target.value })}
            />
          </Field>
          <LocalizedInput idPrefix={`${block.id}-cap`} label="Caption" value={block.caption} onChange={(caption) => onChange({ ...block, caption })} />
        </div>
      );

    case "metrics":
      return (
        <div className="space-y-3">
          {block.items.map((m, i) => (
            <div key={m.id} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[8rem_1fr_auto] sm:items-start">
              <Field label="Value" htmlFor={`${m.id}-v`}>
                <Input id={`${m.id}-v`} value={m.value} maxLength={40} onChange={(e) => onChange({ ...block, items: block.items.map((x, xi) => (xi === i ? { ...x, value: e.target.value } : x)) })} />
              </Field>
              <LocalizedInput idPrefix={`${m.id}-l`} label="Label" value={m.label} onChange={(label) => onChange({ ...block, items: block.items.map((x, xi) => (xi === i ? { ...x, label } : x)) })} />
              <Button variant="ghost" size="icon" className="sm:mt-6" aria-label="Remove metric" onClick={() => onChange({ ...block, items: block.items.filter((_, xi) => xi !== i) })}>
                <Trash2 />
              </Button>
            </div>
          ))}
          {block.items.length < 8 && (
            <Button variant="secondary" size="sm" onClick={() => onChange({ ...block, items: [...block.items, { id: uid("m"), value: "", label: { en: "", id: "" } }] })}>
              <Plus />
              Add metric
            </Button>
          )}
        </div>
      );

    case "links":
      return (
        <div className="space-y-3">
          {block.items.map((l, i) => (
            <div key={l.id} className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
              <LocalizedInput idPrefix={`${l.id}-l`} label="Label" value={l.label} onChange={(label) => onChange({ ...block, items: block.items.map((x, xi) => (xi === i ? { ...x, label } : x)) })} />
              <Field label="URL" htmlFor={`${l.id}-u`} hint="https://, mailto: or tel:">
                <Input id={`${l.id}-u`} value={l.url} onChange={(e) => onChange({ ...block, items: block.items.map((x, xi) => (xi === i ? { ...x, url: e.target.value } : x)) })} />
              </Field>
              <Button variant="ghost" size="icon" className="sm:mt-6" aria-label="Remove link" onClick={() => onChange({ ...block, items: block.items.filter((_, xi) => xi !== i) })}>
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button variant="secondary" size="sm" onClick={() => onChange({ ...block, items: [...block.items, { id: uid("l"), label: { en: "", id: "" }, url: "" }] })}>
            <Plus />
            Add link
          </Button>
        </div>
      );

    case "image":
      return (
        <div className="space-y-3">
          <MediaPicker assets={media} value={block.media} onChange={(m) => onChange({ ...block, media: m })} />
          <p className="text-xs text-muted">Alt text comes from the media library, where each asset has English and Indonesian descriptions.</p>
          <LocalizedInput idPrefix={`${block.id}-cap`} label="Caption" value={block.caption} onChange={(caption) => onChange({ ...block, caption })} />
        </div>
      );

    case "gallery":
      return (
        <div className="space-y-3">
          {block.items.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {block.items.map((m, i) => (
                <li key={`${m.id}-${i}`} className="relative size-20 overflow-hidden rounded-md border border-border-strong">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.alt.en} className="size-full object-cover" />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={() => onChange({ ...block, items: block.items.filter((_, xi) => xi !== i) })}
                    className="absolute right-1 top-1 grid size-6 place-items-center rounded-xs bg-background/90 text-foreground hover:bg-accent hover:text-accent-foreground"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <MediaPicker
            assets={media}
            value={null}
            label="Add image"
            compact
            onChange={(m: MediaRef | null) => m && onChange({ ...block, items: [...block.items, m] })}
          />
        </div>
      );

    case "video":
      return (
        <div className="space-y-1">
          <Field label="Video URL" htmlFor={`${block.id}-url`} hint="https link to a video file. Cloudinary video upload arrives in Phase 4.">
            <Input
              id={`${block.id}-url`}
              placeholder="https://"
              value={block.media?.url ?? ""}
              onChange={(e) => {
                const url = e.target.value.trim();
                onChange({
                  ...block,
                  media: url ? { id: block.media?.id ?? uid("vid"), type: "video", url, alt: block.media?.alt ?? { en: "", id: "" } } : null,
                });
              }}
            />
          </Field>
          {block.media && (
            <LocalizedInput
              idPrefix={`${block.id}-alt`}
              label="Description (accessible label)"
              value={block.media.alt}
              onChange={(alt) => block.media && onChange({ ...block, media: { ...block.media, alt } })}
            />
          )}
          <LocalizedInput idPrefix={`${block.id}-cap`} label="Caption" value={block.caption} onChange={(caption) => onChange({ ...block, caption })} />
        </div>
      );
  }
}
