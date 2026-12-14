import { describe, expect, it } from "vitest";
import { createViewReporter } from "@/lib/analytics/ref";

describe("createViewReporter", () => {
  it("sends only the path without a link code", () => {
    const report = createViewReporter();
    expect(report("/", "")).toEqual({ path: "/" });
    expect(report("/", "?focus=ios")).toEqual({ path: "/" });
    expect(report("/", "?ref=not%20valid")).toEqual({ path: "/" });
  });

  it("counts one visit per link, and remembers the code on later pages", () => {
    const report = createViewReporter();
    expect(report("/", "?focus=ios&ref=K7F3QD")).toEqual({ path: "/", ref: "k7f3qd", visit: true });
    expect(report("/projects/my-app", "?focus=ios")).toEqual({ path: "/projects/my-app", ref: "k7f3qd" });
    expect(report("/", "?focus=ios&ref=k7f3qd")).toEqual({ path: "/", ref: "k7f3qd" });
    expect(report("/", "?ref=other-link")).toEqual({ path: "/", ref: "other-link", visit: true });
  });
});
