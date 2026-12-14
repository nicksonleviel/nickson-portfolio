import { describe, expect, it } from "vitest";
import { createFixtureSnapshot } from "@/dev/fixtures";
import { videoSrc } from "@/lib/cloudinary/urls";
import { projectMetadata } from "@/lib/seo/metadata";
import { appShowcaseSchema, appStoreId, emptyAppShowcase } from "@/lib/validation/content";

const valid = (patch: object) => appShowcaseSchema.safeParse({ ...emptyAppShowcase(), ...patch }).success;
const media = (type: "image" | "video") => ({ id: "m", type, url: "https://res.cloudinary.com/demo/a", alt: { en: "", id: "" } });

describe("app showcase", () => {
  it("can be completely empty", () => {
    expect(valid({})).toBe(true);
  });

  it.each(["https://apps.apple.com/app/name/id123456789", "https://apps.apple.com/id/app/my-app/id123?l=id", "https://apps.apple.com/us/app/id123"])("accepts %s", (appStoreUrl) => {
    expect(valid({ appStoreUrl })).toBe(true);
  });
  it.each(["https://apps.apple.com/app/name", "http://apps.apple.com/app/id123", "https://apps.apple.com.evil.test/app/id123", "https://evil.test/https://apps.apple.com/app/id123", "javascript:alert(1)"])(
    "rejects %s",
    (appStoreUrl) => {
      expect(valid({ appStoreUrl })).toBe(false);
    },
  );

  it("accepts only public TestFlight links", () => {
    expect(valid({ testFlightUrl: "https://testflight.apple.com/join/AbCd1234" })).toBe(true);
    expect(valid({ testFlightUrl: "https://testflight.apple.com/" })).toBe(false);
    expect(valid({ testFlightUrl: "https://apps.apple.com/app/id123" })).toBe(false);
  });

  it("keeps images and videos in their own fields", () => {
    expect(valid({ screenshots: [media("image")], demoVideo: media("video") })).toBe(true);
    expect(valid({ screenshots: [media("video")] })).toBe(false);
    expect(valid({ demoVideo: media("image") })).toBe(false);
    expect(valid({ icon: media("image") })).toBe(true);
    expect(valid({ icon: media("video") })).toBe(false);
  });
});

describe("Smart App Banner", () => {
  it.each([
    ["https://apps.apple.com/app/name/id123456789", "123456789"],
    ["https://apps.apple.com/id/app/my-app/id123?l=id", "123"],
    ["https://apps.apple.com/us/app/id5-timer/id987/", "987"],
    ["", null],
  ])("reads the app id from %j", (url, id) => {
    expect(appStoreId(url)).toBe(id);
  });

  it("is only on projects with an App Store link", () => {
    const content = createFixtureSnapshot();
    const [project] = content.projects;
    expect(projectMetadata(content, "en", project).itunes).toEqual({ appId: "123456789" });
    const testFlightOnly = { ...project, app: { ...project.app, appStoreUrl: "" } };
    expect(projectMetadata(content, "en", testFlightOnly)).not.toHaveProperty("itunes");
  });
});

describe("videoSrc", () => {
  it("delivers every upload as MP4 and leaves other addresses alone", () => {
    expect(videoSrc("https://res.cloudinary.com/demo/video/upload/v1/portfolio/videos/demo.mov", 800)).toBe(
      "https://res.cloudinary.com/demo/video/upload/q_auto,w_800,c_limit/v1/portfolio/videos/demo.mp4",
    );
    expect(videoSrc("https://example.com/demo.mov")).toBe("https://example.com/demo.mov");
  });
});
