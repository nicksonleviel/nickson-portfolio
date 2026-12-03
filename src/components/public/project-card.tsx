import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Locale, MediaRef, Project } from "@/lib/validation/content";
import { MediaImage, MediaPlaceholder } from "@/components/shared/media-image";
import { Badge } from "@/components/ui/badge";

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

export function ProjectCard({ data, priority = false }: { data: ProjectCardData; priority?: boolean }) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-border bg-surface transition-[border-color,transform] duration-[var(--duration-slow)] ease-[var(--ease-out)] hover:-translate-y-0.5 hover:border-border-strong">
      <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-elevated">
        <div className="h-full w-full transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.03]">
          {data.thumbnail ? (
            <MediaImage
              media={data.thumbnail}
              locale={data.locale}
              priority={priority}
              sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
            />
          ) : (
            <MediaPlaceholder />
          )}
        </div>
        <ArrowUpRight
          aria-hidden
          className="absolute right-3 top-3 size-8 rounded-md bg-glass p-2 text-foreground opacity-0 backdrop-blur transition-all duration-[var(--duration-base)] group-hover:translate-x-0 group-hover:opacity-100 sm:translate-x-1"
        />
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 font-mono text-[0.6875rem] uppercase tracking-wider text-muted">
          <span>{data.categoryLabel}</span>
          {data.year && <span>{data.year}</span>}
        </div>
        <h3 className="mt-3 text-lg font-semibold leading-snug tracking-tight">
          <Link
            href={data.href}
            className="rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-ring"
          >
            {data.title}
            <span className="sr-only"> - {data.cta}</span>
          </Link>
        </h3>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{data.summary}</p>

        {data.technologies.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-1.5 pt-1" aria-label="Technologies">
            {data.technologies.slice(0, 4).map((tech) => (
              <li key={tech}>
                <Badge>{tech}</Badge>
              </li>
            ))}
            {data.technologies.length > 4 && (
              <li>
                <Badge>+{data.technologies.length - 4}</Badge>
              </li>
            )}
          </ul>
        )}
      </div>
    </article>
  );
}
