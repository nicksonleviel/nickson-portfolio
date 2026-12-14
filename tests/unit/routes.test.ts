import { describe, expect, it } from "vitest";
import { buildHref, stripLocale } from "@/lib/i18n/routes";

describe("language switch links", () => {
  // Prerendered English pages report "/en/..." even though visitors see no prefix.
  it.each([
    ["/", "/id", "/"],
    ["/en", "/id", "/"],
    ["/id", "/id", "/"],
    ["/en/projects", "/id/projects", "/projects"],
    ["/projects/my-app", "/id/projects/my-app", "/projects/my-app"],
    ["/id/about", "/id/about", "/about"],
    // Focus pages are prerendered at an address visitors never see.
    ["/en/focus/ios", "/id", "/"],
    ["/id/focus/ios/projects", "/id/projects", "/projects"],
  ])("from %s go to %s and %s", (pathname, indonesian, english) => {
    const path = stripLocale("public", pathname);
    expect(buildHref("public", "id", path)).toBe(indonesian);
    expect(buildHref("public", "en", path)).toBe(english);
  });

  it("only removes a whole language segment", () => {
    expect(stripLocale("public", "/energy")).toBe("/energy");
    expect(stripLocale("preview", "/admin/preview/en/about")).toBe("/about");
  });
});
