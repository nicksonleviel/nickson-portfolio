import { describe, expect, it } from "vitest";
import { toMarkdown } from "@/lib/api/markdown";
import type { RichNode } from "@/lib/validation/content";

const t = (text: string, ...marks: (string | { type: "link"; attrs: { href: string } })[]): RichNode => ({
  type: "text",
  text,
  marks: marks.map((m) => (typeof m === "string" ? { type: m } : m)) as RichNode["marks"],
});
const n = (type: RichNode["type"], ...content: RichNode[]): RichNode => ({ type, content });
const p = (...content: RichNode[]) => n("paragraph", ...content);
const md = (...content: RichNode[]) => toMarkdown({ type: "doc", content });

describe("toMarkdown", () => {
  it("writes inline styles, with spaces outside the markers", () => {
    expect(md(p(t("Built with "), t("SwiftUI ", "bold"), t("and", "italic"), t(" "), t("old", "strike")))).toBe("Built with **SwiftUI** *and* ~~old~~");
    expect(md(p(t("both", "bold", "italic"), t(" "), t("a`b", "code")))).toBe("***both*** ``a`b``");
    expect(md(p(t("site", { type: "link", attrs: { href: "https://a.test/x_(1)" } })))).toBe("[site](<https://a.test/x_(1)>)");
  });

  it("keeps characters that look like formatting as text", () => {
    expect(md(p(t("a*b_c [x] <b> &amp; R&D")))).toBe("a\\*b\\_c \\[x\\] \\<b\\> \\&amp; R&D");
    expect(md(p(t("# not a heading")), p(t("- not a list")), p(t("1. not a list")))).toBe("\\# not a heading\n\n\\- not a list\n\n1\\. not a list");
  });

  it("writes blocks and nested lists", () => {
    const list = n("bulletList", n("listItem", p(t("one")), n("orderedList", n("listItem", p(t("first"))), n("listItem", p(t("second"))))), n("listItem", p(t("two"))));
    expect(md({ type: "heading", attrs: { level: 1 }, content: [t("Title")] }, list)).toBe("### Title\n\n- one\n\n  1. first\n  2. second\n- two");
    expect(md(n("blockquote", p(t("a")), p(t("b"))), { type: "horizontalRule" })).toBe("> a\n>\n> b\n\n---");
    expect(md(p(t("a"), { type: "hardBreak" }, t("b")))).toBe("a\\\nb");
    expect(md(n("codeBlock", t("let a = *b\n```")))).toBe("````\nlet a = *b\n```\n````");
  });

  it("returns nothing for empty text", () => {
    expect(toMarkdown(null)).toBe("");
    expect(md(p(), p(t("  ")))).toBe("");
  });
});
