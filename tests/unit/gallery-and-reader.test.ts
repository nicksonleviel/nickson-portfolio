import { describe, expect, it } from "vitest";
import { dragTarget, slideDistance } from "@/components/public/carousel-math";
import { deviceShape, shapeFor } from "@/components/public/device-shape";
import { chunkText } from "@/components/public/reader-text";

describe("gallery", () => {
  it("measures how far a slide is from the middle, up to two", () => {
    expect(slideDistance(0, 200)).toBe(0);
    expect(slideDistance(-100, 200)).toBe(0.5);
    expect(slideDistance(900, 200)).toBe(2);
    expect(slideDistance(50, 0)).toBe(0);
  });

  const drag = (patch: Partial<Parameters<typeof dragTarget>[0]>) => dragTarget({ from: 2, nearest: 2, moved: 0, speed: 0, total: 5, ...patch });

  it("follows the slide under the middle after a long drag", () => {
    expect(drag({ nearest: 4, moved: -500 })).toBe(4);
  });

  it("moves one slide for a short drag or a flick, and stays for a wobble", () => {
    expect(drag({ moved: -60 })).toBe(3);
    expect(drag({ moved: 60 })).toBe(1);
    expect(drag({ moved: -20, speed: -0.8 })).toBe(3);
    expect(drag({ moved: -20, speed: -0.1 })).toBe(2);
    expect(drag({ from: 4, nearest: 4, moved: -200 })).toBe(4);
  });
});

describe("device shape", () => {
  it("takes an iPad's shape from its screenshots, whichever way they are turned", () => {
    expect(deviceShape("ipad", [{ width: 1194, height: 834 }])).toBeCloseTo(834 / 1194);
    expect(deviceShape("ipad", [{ width: 834, height: 1194 }])).toBeCloseTo(834 / 1194);
  });

  it("keeps the usual shape for files that are not a real screen", () => {
    expect(deviceShape("ipad", [{ width: 1920, height: 1080 }])).toBe(3 / 4);
    expect(deviceShape("iphone", [{}])).toBe(402 / 874);
  });

  it("shapes a browser window from the first wide screenshot, skipping tall captures", () => {
    expect(deviceShape("website", [{ width: 390, height: 844 }, { width: 1920, height: 1080 }])).toBeCloseTo(1080 / 1920);
    expect(deviceShape("website", [{ width: 1440, height: 5000 }])).toBe(10 / 16);
  });

  it("keeps the iPhone at 402 by 874, whatever shape its screenshots are", () => {
    expect(deviceShape("iphone", [{ width: 1179, height: 2556 }, { width: 1206, height: 5200 }])).toBe(402 / 874);
  });
  it("gives each iPad screenshot a frame of its own shape, and keeps the app shape for anything else", () => {
    const app = deviceShape("ipad", [{ width: 2048, height: 2732 }]);
    expect(shapeFor("ipad", { width: 2048, height: 2732 }, app)).toBeCloseTo(2048 / 2732);
    expect(shapeFor("ipad", { width: 1488, height: 2266 }, app)).toBeCloseTo(1488 / 2266);
    expect(shapeFor("ipad", { width: 2266, height: 1488 }, app)).toBeCloseTo(1488 / 2266);
    expect(shapeFor("ipad", { width: 1640, height: 6000 }, app)).toBe(app);
    expect(shapeFor("ipad", {}, app)).toBe(app);
    expect(shapeFor("iphone", { width: 1179, height: 2556 }, 402 / 874)).toBe(402 / 874);
  });
  it("uses the first file with a real screen shape", () => {
    expect(deviceShape("iphone", [{ width: 1000, height: 1000 }, { width: 402, height: 874 }])).toBeCloseTo(402 / 874);
  });
});

describe("read aloud text", () => {
  it("leaves short text whole and drops bare separators", () => {
    expect(chunkText("  A  short\nline. ")).toEqual(["A short line."]);
    expect(chunkText(" / ")).toEqual([]);
    expect(chunkText("•")).toEqual([]);
  });

  it("splits long text after sentences, without losing words", () => {
    const text = `${"This is one sentence of a paragraph. ".repeat(12)}${"word ".repeat(80)}`;
    const chunks = chunkText(text);
    expect(chunks.every((c) => c.length <= 180)).toBe(true);
    expect(chunks[0].endsWith(".")).toBe(true);
    expect(chunks.join(" ")).toBe(text.trim());
  });

  it("cuts a single enormous word rather than looping", () => {
    expect(chunkText("a".repeat(400)).join("")).toBe("a".repeat(400));
  });
});
