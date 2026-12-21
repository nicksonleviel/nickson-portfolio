import { describe, expect, it } from "vitest";
import { resolveView } from "@/lib/analytics/paths";

describe("resolveView", () => {
  it.each([
    ["/", { page: "home" }],
    ["/projects", { page: "projects" }],
    ["/about", { page: "about" }],
    ["/contact", { page: "contact" }],
    ["/cv", { page: "resume" }],
    ["/resume", { page: "resume" }],
    ["/projects/my-app", { page: "projects", slug: "my-app" }],
  ])("counts the public page %s", (path, target) => {
    expect(resolveView(path)).toEqual(target);
  });

  it("counts both languages together", () => {
    expect(resolveView("/id")).toEqual({ page: "home" });
    expect(resolveView("/en")).toEqual({ page: "home" });
    expect(resolveView("/id/about")).toEqual({ page: "about" });
    expect(resolveView("/id/projects/my-app")).toEqual({ page: "projects", slug: "my-app" });
  });

  it("ignores query strings, fragments and trailing slashes", () => {
    expect(resolveView("/?focus=ios&ref=cv")).toEqual({ page: "home" });
    expect(resolveView("/about/#skills")).toEqual({ page: "about" });
    expect(resolveView("/projects/my-app/?x=1")).toEqual({ page: "projects", slug: "my-app" });
  });

  it.each(["/admin", "/admin/", "/admin/projects", "/admin/preview/en", "/id/admin", "/api", "/api/auth/session"])("never counts %s", (path) => {
    expect(resolveView(path)).toBeNull();
  });

  it.each([
    "",
    "about",
    "https://example.com/about",
    "/unknown",
    "/idea",
    "/projects/a/b",
    "/projects/Upper-Case",
    "/projects/under_score",
    "/projects/-leading",
    "/projects/trailing-",
    "/projects/a..b",
    "/projects/%2e%2e",
    "/constructor",
    "/__proto__",
    `/projects/${"a".repeat(81)}`,
    `/${"a".repeat(250)}`,
  ])("rejects the junk path %j", (path) => {
    expect(resolveView(path)).toBeNull();
  });

  it("rejects values that are not strings", () => {
    expect(resolveView(undefined as never)).toBeNull();
    expect(resolveView({} as never)).toBeNull();
  });
});
