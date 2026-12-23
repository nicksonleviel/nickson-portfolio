import { describe, expect, it } from "vitest";
import { whatsappUrl } from "@/lib/contact";

describe("WhatsApp link", () => {
  it("keeps only the digits of an international number", () => {
    expect(whatsappUrl("+62 812 9848 1118")).toBe("https://wa.me/6281298481118");
    expect(whatsappUrl("0062-812-9848-1118")).toBe("https://wa.me/6281298481118");
    expect(whatsappUrl("(+1) 415 555 0100")).toBe("https://wa.me/14155550100");
  });
  it("gives nothing for a number too short to be real", () => {
    expect(whatsappUrl("")).toBe("");
    expect(whatsappUrl("12 34")).toBe("");
  });
});
