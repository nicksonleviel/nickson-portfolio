import "server-only";
import { getContentSource } from "@/lib/env";
import type { UploadMode } from "./kinds";

export type CloudinaryEnv = { cloudName: string; apiKey: string; apiSecret: string };

const NAMES = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"] as const;

/** Names (never values) of Cloudinary variables that are empty. */
export function missingCloudinaryEnv(): string[] {
  return NAMES.filter((n) => !process.env[n]?.trim());
}

/** The API secret lives only here, on the server. It is never sent to the browser. */
export function getCloudinaryEnv(): CloudinaryEnv | null {
  if (missingCloudinaryEnv().length > 0) return null;
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!.trim(),
    apiKey: process.env.CLOUDINARY_API_KEY!.trim(),
    apiSecret: process.env.CLOUDINARY_API_SECRET!.trim(),
  };
}

export function getUploadMode(): UploadMode {
  if (getCloudinaryEnv()) return "cloudinary";
  return getContentSource() === "mock" ? "prototype" : "unavailable";
}
