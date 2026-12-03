"use client";

import { Toaster as Sonner } from "sonner";

/** Toasts styled from tokens only. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      closeButton
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "glass-strong flex w-full items-start gap-3 rounded-xl p-4 text-sm text-foreground",
          title: "font-medium",
          description: "text-muted",
          success: "!border-cool",
          error: "!border-accent",
          closeButton: "!bg-elevated !text-foreground !border-border-strong",
        },
      }}
    />
  );
}
