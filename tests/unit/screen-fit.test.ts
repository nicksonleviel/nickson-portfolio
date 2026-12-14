import { describe, expect, it } from "vitest";
import { screenFit } from "@/components/public/screen-fit";

const IPHONE = 1179 / 2556;

describe("screenFit", () => {
  it("fills the screen with screenshots of the same shape, also from other iPhone sizes", () => {
    expect(screenFit({ width: 1179, height: 2556 }, IPHONE)).toBe("object-cover");
    expect(screenFit({ width: 1320, height: 2868 }, IPHONE)).toBe("object-cover");
  });

  it("shows other shapes whole, and files of unknown size too", () => {
    expect(screenFit({ width: 750, height: 1334 }, IPHONE)).toBe("object-contain");
    expect(screenFit({ width: 1000, height: 1000 }, 3 / 4)).toBe("object-contain");
    expect(screenFit({}, IPHONE)).toBe("object-contain");
  });
});
