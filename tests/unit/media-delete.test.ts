import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { destroyResource } from "@/lib/cloudinary/api";
import { emptySnapshot } from "@/lib/content/defaults";
import { mediaPlaces } from "@/services/media";
import type { MediaRef } from "@/lib/validation/content";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const cloudinary = () => {
  vi.stubEnv("CLOUDINARY_CLOUD_NAME", "demo");
  vi.stubEnv("CLOUDINARY_API_KEY", "key123");
  vi.stubEnv("CLOUDINARY_API_SECRET", "secret456");
};
const answer = (body: object, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

describe("deleting from Cloudinary", () => {
  it("sends a signed destroy request for the right file and kind", async () => {
    cloudinary();
    const fetch = answer({ result: "ok" });
    vi.stubGlobal("fetch", fetch);
    await destroyResource("video", "portfolio/media/clip");
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.cloudinary.com/v1_1/demo/video/destroy");
    const body = new URLSearchParams(init.body as string);
    expect(body.get("public_id")).toBe("portfolio/media/clip");
    expect(body.get("api_key")).toBe("key123");
    // Cloudinary's rule: SHA-1 of the sorted parameters, then the secret. The key and the secret are never in it as values.
    const signed = `invalidate=true&public_id=portfolio/media/clip&timestamp=${body.get("timestamp")}secret456`;
    expect(body.get("signature")).toBe(createHash("sha1").update(signed).digest("hex"));
    expect(body.has("api_secret")).toBe(false);
  });

  it("counts a file that is already gone as deleted", async () => {
    cloudinary();
    vi.stubGlobal("fetch", answer({ result: "not found" }));
    await expect(destroyResource("image", "gone")).resolves.toBeUndefined();
  });

  it("reports a refused delete, so the library keeps the asset", async () => {
    cloudinary();
    vi.stubGlobal("fetch", answer({ error: { message: "Invalid signature" } }, 401));
    await expect(destroyResource("image", "x")).rejects.toThrow();
    vi.stubGlobal("fetch", answer({ result: "error" }));
    await expect(destroyResource("image", "x")).rejects.toThrow();
  });
});

describe("where an asset is used", () => {
  const image = (id: string): MediaRef => ({ id, type: "image", url: `https://res.cloudinary.com/demo/image/upload/${id}.jpg`, alt: { en: "", id: "" } });

  it("names the profile and each project that shows it", () => {
    const snapshot = emptySnapshot();
    snapshot.profile.portrait = image("a");
    const base = { ...snapshot.projects[0] };
    snapshot.projects = [
      { ...base, id: "p1", slug: "niot", title: { en: "NIOT", id: "" }, thumbnail: image("a") } as never,
      { ...base, id: "p2", slug: "other", title: { en: "Other", id: "" }, thumbnail: image("b") } as never,
    ];
    expect(mediaPlaces("a", snapshot)).toEqual(["Profile", "Project: NIOT"]);
    expect(mediaPlaces("b", snapshot)).toEqual(["Project: Other"]);
    expect(mediaPlaces("c", snapshot)).toEqual([]);
  });
});
