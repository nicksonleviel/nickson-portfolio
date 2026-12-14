import Link from "next/link";
import type { Focus } from "@/lib/validation/content";
import { cn } from "@/lib/utils";

/** Toggle buttons for the focuses a project or skill belongs to. Any number can be on. */
export function FocusTags({
  label,
  focuses,
  value,
  onChange,
  compact = false,
  className,
}: {
  label: string;
  focuses: Focus[];
  value: string[];
  onChange: (next: string[]) => void;
  /** Smaller buttons for rows, and nothing at all when no focus exists. */
  compact?: boolean;
  className?: string;
}) {
  if (focuses.length === 0) {
    if (compact) return null;
    return (
      <p className="text-sm text-muted">
        No focuses yet. Add one on the{" "}
        <Link href="/admin/focus" className="link-underline text-accent-text">
          Focus views
        </Link>{" "}
        page.
      </p>
    );
  }
  return (
    <div role="group" aria-label={label} className={cn("flex flex-wrap gap-1.5", className)}>
      {[...focuses]
        .sort((a, b) => a.order - b.order)
        .map((f) => {
          const on = value.includes(f.id);
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((id) => id !== f.id) : [...value, f.id])}
              className={cn(
                "rounded-full border font-medium transition-colors duration-[var(--duration-fast)]",
                compact ? "h-7 px-2.5 text-xs" : "h-9 px-4 text-[0.8125rem]",
                on ? "border-accent bg-accent text-accent-foreground" : "border-border-strong text-muted hover:text-foreground",
              )}
            >
              {f.name.en || f.id}
            </button>
          );
        })}
    </div>
  );
}
