import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[0.8125rem] font-medium leading-5 tracking-wide",
  {
    variants: {
      tone: {
        neutral: "border-[var(--glass-border)] bg-[var(--glass-fill)] text-muted",
        cool: "border-transparent bg-cool-soft text-cool",
        accent: "border-transparent bg-accent-soft text-accent-text",
        solid: "border-transparent bg-elevated text-foreground",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export function Badge({
  className,
  tone,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
