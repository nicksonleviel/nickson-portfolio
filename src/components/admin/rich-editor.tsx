"use client";

import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useState } from "react";
import { Bold, Code, Code2, Heading3, Heading4, Italic, Link2, List, ListOrdered, Quote, Redo2, Strikethrough, Undo2 } from "lucide-react";
import type { RichDoc } from "@/lib/validation/content";
import { cn } from "@/lib/utils";

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid size-9 place-items-center rounded-sm text-muted transition-colors hover:bg-elevated hover:text-foreground disabled:opacity-40",
        active && "bg-elevated text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("");
  const valid = /^(https?:\/\/|mailto:)/i.test(url);

  return (
    <div className="border-b border-border">
      <div className="flex flex-wrap items-center gap-0.5 p-1.5">
        <Tool label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="size-4" />
        </Tool>
        <Tool label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="size-4" />
        </Tool>
        <Tool label="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough className="size-4" />
        </Tool>
        <Tool label="Inline code" active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()}>
          <Code className="size-4" />
        </Tool>
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Tool label="Heading" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <Heading3 className="size-4" />
        </Tool>
        <Tool label="Subheading" active={editor.isActive("heading", { level: 4 })} onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}>
          <Heading4 className="size-4" />
        </Tool>
        <Tool label="Bulleted list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="size-4" />
        </Tool>
        <Tool label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="size-4" />
        </Tool>
        <Tool label="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote className="size-4" />
        </Tool>
        <Tool label="Code block" active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
          <Code2 className="size-4" />
        </Tool>
        <Tool
          label="Link"
          active={editor.isActive("link")}
          onClick={() => {
            setUrl((editor.getAttributes("link").href as string | undefined) ?? "");
            setLinkOpen((o) => !o);
          }}
        >
          <Link2 className="size-4" />
        </Tool>
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <Tool label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 className="size-4" />
        </Tool>
        <Tool label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 className="size-4" />
        </Tool>
      </div>
      {linkOpen && (
        <div className="flex flex-wrap items-center gap-2 border-t border-border p-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            aria-label="Link URL"
            aria-invalid={!!url && !valid}
            className="h-9 min-w-0 flex-1 rounded-sm border border-border-strong bg-background px-2.5 text-sm outline-none focus:border-ring aria-[invalid=true]:border-accent"
          />
          <button
            type="button"
            disabled={!valid}
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
              setLinkOpen(false);
            }}
            className="h-9 rounded-sm bg-accent px-3 text-[0.8125rem] font-medium text-accent-foreground disabled:opacity-40"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              setLinkOpen(false);
            }}
            className="h-9 rounded-sm px-3 text-[0.8125rem] text-muted hover:bg-elevated"
          >
            Remove
          </button>
          {!!url && !valid && <p className="w-full text-xs text-accent-text">Use an http(s) or mailto link.</p>}
        </div>
      )}
    </div>
  );
}

const EMPTY: RichDoc = { type: "doc", content: [{ type: "paragraph" }] };

/**
 * Tiptap editor producing allow-listed JSON (no HTML). The extension set is
 * restricted to the node and mark types the content schema accepts.
 */
export function RichEditor({
  value,
  onChange,
  label,
}: {
  value: RichDoc | null;
  onChange: (v: RichDoc | null) => void;
  label: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [3, 4] },
        underline: false,
        link: { openOnClick: false, autolink: false, protocols: ["http", "https", "mailto"] },
      }),
    ],
    content: value ?? EMPTY,
    editorProps: {
      attributes: { "aria-label": label, role: "textbox", "aria-multiline": "true" },
    },
    onUpdate: ({ editor: e }) => {
      const json = e.getJSON() as RichDoc;
      const empty = !e.getText().trim() && !e.isActive("horizontalRule");
      onChange(empty ? null : json);
    },
  });

  if (!editor) return <div className="h-40 animate-pulse rounded-md border border-border bg-background" aria-hidden />;

  return (
    <div className="rich-editor overflow-hidden rounded-md border border-border-strong bg-background focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}
