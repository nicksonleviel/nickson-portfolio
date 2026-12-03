import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-md border border-[var(--glass-border)] bg-[color-mix(in_srgb,var(--background)_55%,transparent)] px-3 text-sm text-foreground shadow-[inset_0_1px_2px_0_var(--shadow-color)] placeholder:text-muted/70 transition-[border-color,box-shadow] duration-[var(--duration-fast)] hover:border-border-strong focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-accent";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = "text", ...props }, ref) => (
    <input ref={ref} type={type} className={cn(control, "h-11", className)} {...props} />
  ),
);
Input.displayName = "Input";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, rows = 4, ...props }, ref) => (
    <textarea ref={ref} rows={rows} className={cn(control, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />
  ),
);
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <div className="relative">
      <select ref={ref} className={cn(control, "h-11 appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </div>
  ),
);
Select.displayName = "Select";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-[0.8125rem] font-medium text-foreground", className)} {...props} />;
}

/** Label + control + hint/error wrapper with a stable layout for validation messages. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  badge,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  badge?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <div className="mb-1.5 flex items-center gap-2">
        <label htmlFor={htmlFor} className="text-[0.8125rem] font-medium text-foreground">
          {label}
        </label>
        {badge && (
          <span className="rounded-xs bg-elevated px-1.5 py-0.5 font-mono text-[0.625rem] uppercase tracking-wider text-muted">
            {badge}
          </span>
        )}
      </div>
      {children}
      <div className="min-h-5 pt-1 text-xs" aria-live="polite">
        {error ? <p className="text-accent-text">{error}</p> : hint ? <p className="text-muted">{hint}</p> : null}
      </div>
    </div>
  );
}
