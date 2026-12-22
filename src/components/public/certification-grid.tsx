"use client";

import { useState } from "react";
import { ArrowUpRight, Award, Expand, ScrollText } from "lucide-react";
import type { Locale, MediaRef } from "@/lib/validation/content";
import { MediaImage } from "@/components/shared/media-image";
import { Reveal } from "@/components/shared/reveal";
import { Lightbox, type LightboxLabels } from "./lightbox";

export type CertificationItem = {
  id: string;
  kind: string;
  title: string;
  issuer: string;
  date: string;
  dateTime: string;
  url: string;
  image: MediaRef | null;
  viewLabel: string;
};

export function CertificationGrid({ items, locale, labels }: { items: CertificationItem[]; locale: Locale; labels: LightboxLabels & { verify: string; newTab: string } }) {
  const [zoomed, setZoomed] = useState<number | null>(null);
  const images = items.flatMap((i) => (i.image ? [i.image] : []));

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => (
          <Reveal as="li" key={item.id} delay={Math.min((i % 3) * 0.06, 0.18)} className="h-full">
            <article className="lift-card flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface">
              {item.image ? (
                <button
                  type="button"
                  onClick={() => setZoomed(images.indexOf(item.image!))}
                  aria-label={item.viewLabel}
                  className="skeleton-host group relative block aspect-[4/3] cursor-zoom-in overflow-hidden border-b border-border"
                >
                  <MediaImage
                    media={item.image}
                    locale={locale}
                    sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
                    className="object-contain p-3 transition-transform duration-500 ease-[var(--ease-out)] group-hover:scale-[1.04]"
                  />
                  <span
                    aria-hidden
                    className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full bg-black/70 text-white opacity-0 transition-opacity duration-[var(--duration-base)] group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100"
                  >
                    <Expand className="size-4" />
                  </span>
                </button>
              ) : (
                <div aria-hidden className="grid aspect-[4/3] place-items-center border-b border-border bg-accent-soft text-accent-text">
                  {item.url ? <ScrollText className="size-10" strokeWidth={1.25} /> : <Award className="size-10" strokeWidth={1.25} />}
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <p className="font-mono text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-accent-text">{item.kind}</p>
                <h3 className="mt-2 font-display text-lg font-medium leading-snug tracking-tight">{item.title}</h3>
                <p className="mt-1 text-[0.9375rem] text-muted">{item.issuer}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-4">
                  <time dateTime={item.dateTime} className="font-mono text-[0.8125rem] font-medium text-muted">
                    {item.date}
                  </time>
                  {item.url && (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group link-underline inline-flex min-h-8 items-center gap-1 text-sm font-medium text-accent-text"
                    >
                      {labels.verify}
                      <span className="sr-only">
                        : {item.title} {labels.newTab}
                      </span>
                      <ArrowUpRight aria-hidden className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </ul>
      <Lightbox images={images} index={zoomed} onIndexChange={setZoomed} onClose={() => setZoomed(null)} locale={locale} labels={labels} />
    </>
  );
}
