"use client";

import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Sticky save bar shared by every settings-style form. */
export function FormFooter({
  dirty,
  pending,
  onReset,
  label = "Save draft",
}: {
  dirty: boolean;
  pending: boolean;
  onReset?: () => void;
  label?: string;
}) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-10 flex items-center justify-between gap-3 border-t border-border bg-glass px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
      <p className="text-[0.8125rem] text-muted" aria-live="polite">
        {dirty ? "You have unsaved changes." : "All changes saved to draft."}
      </p>
      <div className="flex items-center gap-2">
        {onReset && (
          <Button type="button" variant="ghost" size="sm" disabled={!dirty || pending} onClick={onReset}>
            Discard
          </Button>
        )}
        {/* While saving, the button itself becomes the progress bar. */}
        <Button type="submit" size="sm" disabled={!dirty || pending} aria-busy={pending} className="relative overflow-hidden aria-busy:disabled:opacity-100">
          {pending && <span aria-hidden className="button-progress absolute inset-0 bg-[color-mix(in_srgb,var(--accent-foreground)_22%,transparent)]" />}
          <Save className="relative" />
          <span className="relative">{pending ? "Saving..." : label}</span>
        </Button>
      </div>
    </div>
  );
}
