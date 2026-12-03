import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";

/** Consistent editorial section: eyebrow, title, optional action, hairline top rule. */
export function Section({
  id,
  eyebrow,
  title,
  action,
  children,
  className,
  headingId,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
  className?: string;
  headingId: string;
}) {
  return (
    <section id={id} aria-labelledby={headingId} className={cn("border-b border-border-subtle py-16 sm:py-20 lg:py-24", className)}>
      <div className="container-page">
        <Reveal>
          <div className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow mb-3 flex items-center gap-2">
                <span aria-hidden className="size-1.5 bg-accent" />
                {eyebrow}
              </p>
              <h2 id={headingId} className="heading-xl max-w-2xl">
                {title}
              </h2>
            </div>
            {action && (
              <Link
                href={action.href}
                className="group inline-flex min-h-11 items-center gap-2 self-start text-sm text-muted transition-colors hover:text-foreground sm:self-auto"
              >
                <span className="link-underline">{action.label}</span>
                <ArrowRight className="size-4 transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5" aria-hidden />
              </Link>
            )}
          </div>
        </Reveal>
        {children}
      </div>
    </section>
  );
}

export function PageHeader({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <header className="border-b border-border-subtle">
      <div className="container-page py-14 sm:py-20">
        <Reveal>
          <p className="eyebrow mb-4 flex items-center gap-2">
            <span aria-hidden className="size-1.5 bg-accent" />
            {eyebrow}
          </p>
          <h1 className="heading-xl max-w-3xl text-[clamp(2.25rem,4.5vw+0.5rem,3.75rem)]">{title}</h1>
          {lead && <p className="prose-measure mt-5 text-base leading-relaxed text-muted sm:text-lg">{lead}</p>}
        </Reveal>
      </div>
    </header>
  );
}

export function EmptyState({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center rounded-lg border border-dashed border-border-strong px-6 py-14 text-center">
      <svg aria-hidden viewBox="0 0 48 48" className="mb-5 size-10 text-border-strong" fill="none" stroke="currentColor" strokeWidth="1.25">
        <rect x="6" y="6" width="36" height="36" rx="2" strokeDasharray="3 4" />
        <path d="M6 18h36M18 6v36" strokeOpacity="0.5" />
        <circle cx="30" cy="30" r="3" className="fill-accent stroke-none" />
      </svg>
      <p className="text-base font-medium">{title}</p>
      {body && <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
