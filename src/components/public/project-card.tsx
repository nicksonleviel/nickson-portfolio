import { ArrowRight } from "lucide-react";
import type { Locale, MediaRef, Project } from "@/lib/validation/content";
import { MediaImage, MediaPlaceholder } from "@/components/shared/media-image";
import { cn } from "@/lib/utils";
import { Separated } from "./section";
import { ProjectImageTransition } from "./project-image-transition";
import { SiteLink } from "./site-link";

export type ProjectCardData = {
  id: string;
  href: string;
  title: string;
  summary: string;
  category: Project["category"];
  categoryLabel: string;
  technologies: string[];
  year: number | null;
  thumbnail: MediaRef | null;
  locale: Locale;
  cta: string;
};

/**
 * Image-led project tile. The whole tile is one link (stretched anchor on the
 * title). A frosted caption sits over the image. On hover the tile leans towards the
 * mouse (pointer-effects.tsx), the image shifts slightly and the arrow fills.
 */
export function ProjectCard({
  data,
  priority = false,
  showTech = false,
  className,
}: {
  data: ProjectCardData;
  priority?: boolean;
  /** Show the technology line in the caption (gallery view). */
  showTech?: boolean;
  className?: string;
}) {
  const meta = [data.categoryLabel, data.year].filter(Boolean).join(" \u2022 ");
  const tech = data.technologies.slice(0, 3).join(" \u2022 ");

  return (
    <article data-tilt="" className={cn("group relative min-h-[17rem]", className)}>
      <div className="tilt-body absolute inset-0 isolate overflow-hidden rounded-xl border border-border bg-surface group-hover:border-border-strong group-hover:shadow-[0_18px_40px_-22px_var(--shadow-color)]">
        <ProjectImageTransition projectId={data.id}>
          <div className="skeleton-host absolute inset-0 -z-10 transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.03]">
            {data.thumbnail ? (
              <MediaImage
                media={data.thumbnail}
                locale={data.locale}
                priority={priority}
                sizes="(min-width: 1024px) 600px, (min-width: 640px) 50vw, 100vw"
              />
            ) : (
              <MediaPlaceholder />
            )}
          </div>
        </ProjectImageTransition>
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
        <div aria-hidden className="tilt-light absolute inset-0 -z-10" />
        {/* The whole tile opens the project. The caption's positioned box would contain a stretched
            title link, so this layer covers the picture. It is a duplicate for the pointer only:
            keyboard and screen reader users get the title link below. */}
        <SiteLink href={data.href} transitionTypes={["project"]} aria-hidden tabIndex={-1} className="absolute inset-0" />

        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-4 rounded-lg border border-[var(--glass-border)] bg-[var(--glass-fill-strong)] p-4 backdrop-blur-xl backdrop-saturate-150 transition-colors duration-[var(--duration-base)] group-hover:bg-[var(--glass-fill-hover)]">
          <div className="min-w-0">
            <p className="truncate font-mono text-[0.8125rem] font-medium uppercase tracking-[0.12em] text-accent-text">
              <Separated text={meta} />
            </p>
            <h3 className="mt-1.5 text-base font-medium leading-snug tracking-tight sm:text-[1.0625rem]">
              <SiteLink
                href={data.href}
                transitionTypes={["project"]}
                className="rounded-sm after:absolute after:inset-0 after:z-10 after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-ring"
              >
                {data.title}
              </SiteLink>
            </h3>
            {showTech && tech && <p className="mt-1 truncate font-mono text-[0.8125rem] font-medium text-muted">
              <Separated text={tech} />
            </p>}
          </div>
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--glass-border)] bg-background/50 text-foreground transition-colors duration-[var(--duration-base)] group-hover:border-accent group-hover:bg-accent group-hover:text-accent-foreground"
          >
            <ArrowRight className="size-4 transition-transform duration-[var(--duration-base)] group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
