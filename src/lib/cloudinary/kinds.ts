/** Upload rules shared by the browser (early feedback) and the server (authoritative). No secrets. */
export const UPLOAD_KINDS = {
  image: {
    resourceType: "image",
    folder: "portfolio/images",
    formats: ["jpg", "jpeg", "png", "webp", "gif", "avif"],
    maxBytes: 10 * 1024 * 1024,
    label: "Image",
  },
  video: {
    resourceType: "video",
    folder: "portfolio/videos",
    formats: ["mp4", "webm", "mov"],
    maxBytes: 100 * 1024 * 1024,
    label: "Video",
  },
  pdf: {
    // Stored as a raw asset so it is delivered byte-for-byte.
    resourceType: "raw",
    folder: "portfolio/resume",
    formats: ["pdf"],
    maxBytes: 10 * 1024 * 1024,
    label: "PDF",
  },
} as const;

export type UploadKind = keyof typeof UPLOAD_KINDS;
export const UPLOAD_KIND_IDS = Object.keys(UPLOAD_KINDS) as UploadKind[];

/** "cloudinary" uploads to Cloudinary, "prototype" keeps images in dev memory, "unavailable" refuses uploads. */
export type UploadMode = "cloudinary" | "prototype" | "unavailable";
