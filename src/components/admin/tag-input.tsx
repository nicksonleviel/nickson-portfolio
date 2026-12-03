"use client";

import { useState } from "react";
import { X } from "lucide-react";

/** Chip input: Enter or comma adds, Backspace on empty removes the last. */
export function TagInput({
  id,
  value,
  onChange,
  placeholder = "Add and press Enter",
  max = 30,
}: {
  id: string;
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  function commit() {
    const t = draft.trim().replace(/,$/, "").slice(0, 40);
    if (t && !value.some((v) => v.toLowerCase() === t.toLowerCase()) && value.length < max) onChange([...value, t]);
    setDraft("");
  }

  return (
    <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border border-border-strong bg-background p-1.5 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40">
      {value.map((t) => (
        <span key={t} className="inline-flex h-8 items-center gap-1 rounded-sm bg-elevated pl-2.5 pr-1 text-[0.8125rem]">
          {t}
          <button
            type="button"
            onClick={() => onChange(value.filter((v) => v !== t))}
            aria-label={`Remove ${t}`}
            className="grid size-6 place-items-center rounded-xs text-muted hover:bg-border-strong hover:text-foreground"
          >
            <X className="size-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commit();
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={commit}
        placeholder={value.length ? "" : placeholder}
        className="h-8 min-w-24 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-muted/70"
      />
    </div>
  );
}
