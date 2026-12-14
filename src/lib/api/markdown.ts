import type { RichDoc, RichNode } from "@/lib/validation/content";

/** Characters that would otherwise start formatting. A backslash keeps them as plain text. */
const escapeText = (text: string) => text.replace(/[\\`*_[\]<>~]|&(?=#?\w+;)/g, "\\$&");
/** The same for markers that only count at the start of a line. */
const escapeLineStart = (line: string) => line.replace(/^(\s*)(#{1,6}(?=\s)|[-+](?=\s)|=+$|-+$)/, "$1\\$2").replace(/^(\s*\d+)([.)])(?=\s)/, "$1\\$2");

/** A run of backticks longer than any inside the code, so the code cannot end it early. */
const fence = (code: string, min: number) => "`".repeat(Math.max(min, ...(code.match(/`+/g) ?? []).map((run) => run.length + 1)));

function inlineText(node: RichNode): string {
  const text = node.text ?? "";
  const has = (type: string) => node.marks?.some((m) => m.type === type) ?? false;
  if (!text.trim()) return text;

  // Emphasis does not work with spaces just inside the markers, so they go outside.
  const [, before, core, after] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
  let out = escapeText(core);
  if (has("code")) {
    const ticks = fence(core, 1);
    const pad = core.startsWith("`") || core.endsWith("`") ? " " : "";
    out = `${ticks}${pad}${core}${pad}${ticks}`;
  }
  if (has("strike")) out = `~~${out}~~`;
  if (has("italic")) out = `*${out}*`;
  if (has("bold")) out = `**${out}**`;
  const href = String(node.marks?.find((m) => m.type === "link")?.attrs?.href ?? "");
  if (/^(https?:\/\/|mailto:)/i.test(href)) out = `[${out}](<${href.replace(/[<>\s]/g, encodeURIComponent)}>)`;
  return before + out + after;
}

function inline(nodes: RichNode[] = []): string {
  const text = nodes.map((n) => (n.type === "hardBreak" ? "\\\n" : inlineText(n))).join("");
  return text.split("\n").map(escapeLineStart).join("\n").trim();
}

const indent = (text: string, first: string) =>
  text
    .split("\n")
    .map((line, i) => (i === 0 ? first + line : line && " ".repeat(first.length) + line))
    .join("\n");

function block(node: RichNode): string {
  switch (node.type) {
    case "paragraph":
      return inline(node.content);
    case "heading":
      // The same two levels the website shows.
      return `${"#".repeat(Math.min(Math.max(Number(node.attrs?.level ?? 3), 3), 4))} ${inline(node.content)}`;
    case "bulletList":
      return (node.content ?? []).map((item) => indent(blocks(item.content), "- ")).join("\n");
    case "orderedList":
      return (node.content ?? []).map((item, i) => indent(blocks(item.content), `${i + 1}. `)).join("\n");
    case "blockquote":
      return blocks(node.content)
        .split("\n")
        .map((line) => `> ${line}`.trimEnd())
        .join("\n");
    case "codeBlock": {
      const code = (node.content ?? []).map((c) => c.text ?? "").join("");
      const marks = fence(code, 3);
      return `${marks}\n${code}\n${marks}`;
    }
    case "horizontalRule":
      return "---";
    default:
      return "";
  }
}

const blocks = (nodes: RichNode[] = []): string => nodes.map(block).filter(Boolean).join("\n\n");

/** The editor's rich text as Markdown, which Swift and most other languages can read. */
export const toMarkdown = (doc: RichDoc | null): string => blocks(doc?.content);
