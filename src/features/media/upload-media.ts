"use client";

import type { UploadMode } from "@/lib/cloudinary/kinds";
import type { MediaRef } from "@/lib/validation/content";
import { registerMediaAction, uploadMediaAction } from "./actions";
import { kindOf, uploadToCloudinary, validateFile } from "./upload-client";

/**
 * One upload path for the media library and for every place that picks an image or video.
 * The file is always added to the library; the returned reference can be used straight away.
 */

const PROTOTYPE_MAX = 3 * 1024 * 1024;
const PROTOTYPE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const CLOUD_IMAGES = "image/png,image/jpeg,image/webp,image/gif,image/avif";
const CLOUD_VIDEOS = "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov";

export function acceptFor(mode: UploadMode, kind: "image" | "video" | "any"): string {
  if (mode !== "cloudinary") return PROTOTYPE_TYPES.join(",");
  if (kind === "image") return CLOUD_IMAGES;
  return kind === "video" ? CLOUD_VIDEOS : `${CLOUD_IMAGES},${CLOUD_VIDEOS}`;
}

export type UploadStage = { status: "reading" | "uploading" | "saving"; progress: number; cancellable?: AbortController };

function measure(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    const done = (size: { width: number; height: number } | null) => {
      URL.revokeObjectURL(url);
      resolve(size);
    };
    img.onload = () => done({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => done(null);
    img.src = url;
  });
}

/** Uploads one file and returns it as content can use it. Throws an Error with a message for the person. */
export async function uploadMedia(file: File, mode: UploadMode, onStage: (stage: UploadStage) => void = () => {}): Promise<MediaRef> {
  if (mode === "unavailable") throw new Error("Uploads need Cloudinary. Add the Cloudinary variables to .env.local.");

  if (mode === "prototype") {
    if (!PROTOTYPE_TYPES.includes(file.type)) throw new Error("Use a PNG, JPEG, WebP or GIF image.");
    if (file.size > PROTOTYPE_MAX) throw new Error("Larger than 3 MB (prototype limit).");
    onStage({ status: "reading", progress: 20 });
    const size = await measure(file);
    onStage({ status: "uploading", progress: 70 });
    const data = new FormData();
    data.set("file", file);
    if (size) {
      data.set("width", String(size.width));
      data.set("height", String(size.height));
    }
    const result = await uploadMediaAction(data);
    if (!result.ok) throw new Error(result.error);
    if (!result.data) throw new Error("Upload failed. Nothing was saved.");
    return result.data.ref;
  }

  const kind = kindOf(file);
  if (!kind || kind === "pdf") throw new Error("Use an image (JPG, PNG, WebP, GIF, AVIF) or a video (MP4, WebM, MOV).");
  const invalid = validateFile(file, kind);
  if (invalid) throw new Error(invalid);
  const abort = new AbortController();
  onStage({ status: "uploading", progress: 0, cancellable: abort });
  const uploaded = await uploadToCloudinary(file, kind, {
    signal: abort.signal,
    onProgress: (p) => onStage({ status: "uploading", progress: p * 0.95, cancellable: abort }),
  });
  onStage({ status: "saving", progress: 97 });
  const result = await registerMediaAction({ kind, publicId: uploaded.publicId, fileName: file.name });
  if (!result.ok) throw new Error(result.error);
  if (!result.data) throw new Error("The upload was saved. Reload the page to use it.");
  return result.data.ref;
}
