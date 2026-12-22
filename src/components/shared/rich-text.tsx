import type { ReactNode } from "react";
import type { RichDoc, RichNode } from "@/lib/validation/content";

/**
 * Renders allow-listed Tiptap JSON as React elements. No HTML strings and no
 * dangerouslySetInnerHTML, so stored content cannot inject markup or script.
 */
function renderText(node: RichNode, key: string): ReactNode {
  let out: ReactNode = node.text ?? "";
  for (const mark of node.marks ?? []) {
    switch (mark.type) {
      case "bold":
        out = <strong className="font-semibold text-foreground">{out}</strong>;
        break;
      case "italic":
        out = <em>{out}</em>;
        break;
      case "strike":
        out = <s>{out}</s>;
        break;
      case "code":
        out = <code className="rounded-xs bg-elevated px-1.5 py-0.5 font-mono text-[0.875em] text-foreground">{out}</code>;
        break;
      case "link": {
        const href = String(mark.attrs?.href ?? "");
        if (!/^(https?:\/\/|mailto:)/i.test(href)) break;
        const external = /^https?:/i.test(href);
        out = (
          <a
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="link-marker text-accent-text"
          >
            {out}
          </a>
        );
        break;
      }
    }
  }
  return <span key={key}>{out}</span>;
}

function renderNode(node: RichNode, key: string): ReactNode {
  const children = node.content?.map((c, i) => renderNode(c, `${key}.${i}`));
  switch (node.type) {
    case "text":
      return renderText(node, key);
    case "paragraph":
      return (
        <p key={key} className="leading-[1.75]">
          {children}
        </p>
      );
    case "heading": {
      const level = Math.min(Math.max(Number(node.attrs?.level ?? 3), 3), 4);
      return level === 3 ? (
        <h3 key={key} className="mt-8 text-lg font-semibold tracking-tight text-foreground">
          {children}
        </h3>
      ) : (
        <h4 key={key} className="mt-6 text-base font-semibold text-foreground">
          {children}
        </h4>
      );
    }
    case "bulletList":
      return (
        <ul key={key} className="ml-5 list-disc space-y-2 marker:text-accent">
          {children}
        </ul>
      );
    case "orderedList":
      return (
        <ol key={key} className="ml-5 list-decimal space-y-2 marker:text-muted">
          {children}
        </ol>
      );
    case "listItem":
      return (
        <li key={key} className="pl-1 leading-[1.7] [&>p]:inline">
          {children}
        </li>
      );
    case "blockquote":
      return (
        <blockquote key={key} className="border-l-2 border-accent pl-5 text-foreground">
          {children}
        </blockquote>
      );
    case "codeBlock":
      return (
        <pre key={key} tabIndex={0} className="scroll-thin overflow-x-auto rounded-md border border-border bg-background p-4 font-mono text-sm leading-relaxed">
          <code>{node.content?.map((c) => c.text).join("")}</code>
        </pre>
      );
    case "hardBreak":
      return <br key={key} />;
    case "horizontalRule":
      return <hr key={key} className="border-border" />;
    default:
      return null;
  }
}

export function RichText({ doc, className }: { doc: RichDoc | null; className?: string }) {
  if (!doc?.content?.length) return null;
  return (
    <div className={["space-y-4 text-muted", className].filter(Boolean).join(" ")}>
      {doc.content.map((n, i) => renderNode(n, String(i)))}
    </div>
  );
}

export function isRichEmpty(doc: RichDoc | null): boolean {
  if (!doc?.content?.length) return true;
  const hasText = (n: RichNode): boolean => !!n.text?.trim() || (n.content?.some(hasText) ?? false) || n.type === "horizontalRule";
  return !doc.content.some(hasText);
}
