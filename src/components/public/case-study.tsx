import { ArrowUpRight } from "lucide-react";
import type { Block, Locale, Section } from "@/lib/validation/content";
import { hasText, loc, locRich } from "@/lib/i18n/localize";
import { getT } from "@/i18n/messages";
import { MediaImage } from "@/components/shared/media-image";
import { videoPoster, videoSrc } from "@/lib/cloudinary/urls";
import { isRichEmpty, RichText } from "@/components/shared/rich-text";

function Caption({ text }: { text: string }) {
  return text ? <figcaption className="mt-3 text-sm text-muted">{text}</figcaption> : null;
}

function BlockView({ block, locale }: { block: Block; locale: Locale }) {
  switch (block.type) {
    case "richText": {
      const doc = locRich(block.content, locale);
      return isRichEmpty(doc) ? null : <RichText doc={doc} className="prose-measure" />;
    }
    case "code":
      if (!block.code.trim()) return null;
      return (
        <figure>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="flex items-center justify-between border-b border-border px-4 py-2 font-mono font-medium text-[0.8125rem] uppercase tracking-wider text-muted">
              <span>{block.language || "code"}</span>
            </div>
            <pre tabIndex={0} role="group" aria-label={loc(block.caption, locale) || block.language || "code"} className="scroll-thin overflow-x-auto p-4 font-mono text-[0.8125rem] leading-relaxed text-foreground">
              <code>{block.code}</code>
            </pre>
          </div>
          <Caption text={loc(block.caption, locale)} />
        </figure>
      );
    case "metrics": {
      const items = block.items.filter((i) => i.value.trim());
      if (items.length === 0) return null;
      return (
        <dl className="grid gap-3 sm:grid-cols-3">
          {items.map((m) => (
            <div key={m.id} className="flex flex-col rounded-xl bg-surface p-5">
              <dt className="order-2 mt-1 text-sm text-muted">{loc(m.label, locale)}</dt>
              <dd className="font-mono text-3xl font-medium tracking-tight text-foreground">{m.value}</dd>
            </div>
          ))}
        </dl>
      );
    }
    case "links": {
      const items = block.items.filter((i) => i.url);
      if (items.length === 0) return null;
      return (
        <ul className="space-y-2">
          {items.map((l) => (
            <li key={l.id}>
              <a
                href={l.url}
                target={l.url.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="group flex min-h-12 items-center justify-between gap-4 rounded-xl bg-surface px-5 py-3 text-sm transition-colors hover:bg-elevated"
              >
                <span className="text-foreground">{loc(l.label, locale) || l.url}</span>
                <ArrowUpRight className="size-4 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent-text" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      );
    }
    case "image":
      if (!block.media) return null;
      return (
        <figure>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <MediaImage media={block.media} locale={locale} sizes="(min-width: 1024px) 760px, 100vw" />
          </div>
          <Caption text={loc(block.caption, locale)} />
        </figure>
      );
    case "gallery":
      if (block.items.length === 0) return null;
      return (
        <ul className="grid gap-4 sm:grid-cols-2">
          {block.items.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-lg border border-border bg-surface">
              <MediaImage media={m} locale={locale} sizes="(min-width: 640px) 380px, 100vw" />
            </li>
          ))}
        </ul>
      );
    case "video":
      if (!block.media) return null;
      return (
        <figure>
          <video
            controls
            playsInline
            preload="none"
            poster={videoPoster(block.media.url) || undefined}
            className="w-full rounded-lg border border-border bg-surface"
            aria-label={loc(block.media.alt, locale) || undefined}
          >
            <source src={videoSrc(block.media.url)} />
          </video>
          <Caption text={loc(block.caption, locale)} />
        </figure>
      );
  }
}

function blockHasContent(b: Block, locale: Locale): boolean {
  switch (b.type) {
    case "richText":
      return !isRichEmpty(locRich(b.content, locale));
    case "code":
      return !!b.code.trim();
    case "metrics":
      return b.items.some((i) => i.value.trim());
    case "links":
      return b.items.length > 0;
    case "image":
    case "video":
      return !!b.media;
    case "gallery":
      return b.items.length > 0;
  }
}

/** Sections that are visible and have at least one renderable block. */
export function visibleSections(sections: Section[], locale: Locale): Section[] {
  return sections.filter((s) => !s.hidden && s.blocks.some((b) => blockHasContent(b, locale)));
}

export function sectionTitle(section: Section, locale: Locale): string {
  const standard = getT(locale, "projects")(`sections.${section.kind}`);
  if (!hasText(section.title)) return standard;
  const title = loc(section.title, locale);
  // New sections are saved with the standard title. An older save may spell it in another case.
  return title.toLowerCase() === standard.toLowerCase() ? standard : title;
}

export function CaseStudyBody({ sections, locale }: { sections: Section[]; locale: Locale }) {
  return (
    <div className="space-y-14">
      {sections.map((s) => (
        <section key={s.id} id={`section-${s.id}`} aria-labelledby={`h-${s.id}`} className="scroll-mt-28">
          <h2 id={`h-${s.id}`} className="heading-lg mb-5">
            {sectionTitle(s, locale)}
          </h2>
          <div className="space-y-6">
            {s.blocks.map((b) => (
              <BlockView key={b.id} block={b} locale={locale} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
