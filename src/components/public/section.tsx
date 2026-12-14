import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";
import { SiteLink } from "./site-link";

/** Shared mono eyebrow: small, uppercase, accent colored. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("font-mono text-[0.6875rem] font-medium uppercase tracking-[0.14em] text-accent-text", className)}>{children}</p>
  );
}

/** Editorial section: hairline top rule, mono eyebrow with optional action, heading. */
export function Section({
  id,
  eyebrow,
  title,
  action,
  children,
  className,
  headingId,
  hideTitle = false,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  action?: { href: string; label: string };
  children: ReactNode;
  className?: string;
  headingId: string;
  /** Keep the heading for assistive technology only. */
  hideTitle?: boolean;
}) {
  return (
    <section id={id} aria-labelledby={headingId} className={cn("border-t border-border-subtle py-12 sm:py-14", className)}>
      <div className="container-page">
        <Reveal>
          <div className={cn("flex items-center justify-between gap-4", hideTitle ? "mb-5" : "mb-3")}>
            <Eyebrow>{eyebrow}</Eyebrow>
            {action && (
              <SiteLink
                href={action.href}
                className="group inline-flex min-h-9 items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-[0.12em] text-muted transition-colors hover:text-foreground"
              >
                <span className="link-underline">{action.label}</span>
                <ArrowRight className="size-3.5 transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5" aria-hidden />
              </SiteLink>
            )}
          </div>
          <h2 id={headingId} className={hideTitle ? "sr-only" : "heading-lg mb-8 max-w-2xl"}>
            {title}
          </h2>
        </Reveal>
        {children}
      </div>
    </section>
  );
}

export function PageHeader({ eyebrow, title, lead }: { eyebrow: string; title: string; lead?: string }) {
  return (
    <header>
      <div className="container-page pb-8 pt-12 sm:pt-16">
        <Reveal immediate>
          <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
          <h1 className="heading-xl max-w-3xl text-[clamp(2rem,3.5vw+0.5rem,3rem)]">{title}</h1>
          {lead && <p className="prose-measure mt-4 text-base leading-relaxed text-muted">{lead}</p>}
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
