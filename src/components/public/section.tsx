import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Reveal } from "@/components/shared/reveal";
import { cn } from "@/lib/utils";
import { SiteLink } from "./site-link";

/** Text with "//" or bullet separators, which are drawn but not read out. */
export function Separated({ text }: { text: string }) {
  return text.split(/(\/\/|\u2022)/).map((part, i) =>
    i % 2 ? (
      <span key={i} aria-hidden>
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Shared mono eyebrow: small, uppercase, accent colored. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("font-mono text-[0.8125rem] font-semibold uppercase tracking-[0.12em] text-accent-text", className)}>
      {typeof children === "string" ? <Separated text={children} /> : children}
    </p>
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
    <section id={id} aria-labelledby={headingId} className={cn("py-12 sm:py-16", className)}>
      <div className="container-page">
        <Reveal>
          <div className={cn("flex items-center justify-between gap-4", hideTitle ? "mb-5" : "mb-3")}>
            <Eyebrow>{eyebrow}</Eyebrow>
            {action && (
              <SiteLink
                href={action.href}
                className="group inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium text-muted transition-colors hover:text-foreground"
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
export function EmptyState({ title, body, children, as: Title = "p" }: { title: string; body?: string; children?: ReactNode; as?: "h1" | "p" }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center rounded-lg border border-dashed border-border-strong px-6 py-14 text-center">
      <svg aria-hidden viewBox="0 0 48 48" className="mb-5 size-10 text-border-strong" fill="none" stroke="currentColor" strokeWidth="1.25">
        <rect x="6" y="6" width="36" height="36" rx="2" strokeDasharray="3 4" />
        <path d="M6 18h36M18 6v36" strokeOpacity="0.5" />
        <circle cx="30" cy="30" r="3" className="fill-accent stroke-none" />
      </svg>
      <Title className="text-base font-medium">{title}</Title>
      {body && <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{body}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
