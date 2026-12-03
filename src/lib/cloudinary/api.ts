import "server-only";
import { createHash } from "node:crypto";
import { getCloudinaryEnv, type CloudinaryEnv } from "./config";
import { UPLOAD_KINDS, type UploadKind } from "./kinds";

/**
 * Minimal Cloudinary client: request signing, asset lookup and deletion.
 * Written against the documented REST API with Node's crypto, so there is no extra dependency.
 */

function env(): CloudinaryEnv {
  const e = getCloudinaryEnv();
  if (!e) throw new Error("Cloudinary is not configured.");
  return e;
}

/** SHA-1 over the sorted "key=value" pairs plus the API secret, as Cloudinary requires. */
export function signParams(params: Record<string, string | number>, secret: string): string {
  const base = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] !== undefined)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + secret).digest("hex");
}

export type SignedUpload = {
  cloudName: string;
  apiKey: string;
  uploadUrl: string;
  maxBytes: number;
  fields: Record<string, string>;
};

/** Parameters for one browser upload. They are signed, so the browser cannot change folder or formats. */
export function createUploadSignature(kind: UploadKind): SignedUpload {
  const { cloudName, apiKey, apiSecret } = env();
  const rule = UPLOAD_KINDS[kind];
  const params = {
    allowed_formats: rule.formats.join(","),
    folder: rule.folder,
    timestamp: Math.floor(Date.now() / 1000),
    unique_filename: "true",
    use_filename: "true",
  };
  return {
    cloudName,
    apiKey,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${rule.resourceType}/upload`,
    maxBytes: rule.maxBytes,
    fields: { ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])), signature: signParams(params, apiSecret) },
  };
}

export type CloudinaryResource = {
  public_id: string;
  secure_url: string;
  format?: string;
  bytes: number;
  width?: number;
  height?: number;
  duration?: number;
  created_at?: string;
};

/** Authoritative metadata for an uploaded asset. The browser's own report is never trusted. */
export async function fetchResource(kind: UploadKind, publicId: string): Promise<CloudinaryResource | null> {
  const { cloudName, apiKey, apiSecret } = env();
  const type = UPLOAD_KINDS[kind].resourceType;
  const url = `https://api.cloudinary.com/v1_1/${cloudName}/resources/${type}/upload/${encodeURI(publicId)}`;
  const res = await fetch(url, {
    headers: { Authorization: "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64") },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Cloudinary lookup failed (${res.status}).`);
  return (await res.json()) as CloudinaryResource;
}

/** Deletes an asset from Cloudinary. A missing asset counts as success. */
export async function destroyResource(kind: UploadKind, publicId: string): Promise<void> {
  const { cloudName, apiKey, apiSecret } = env();
  const params = { invalidate: "true", public_id: publicId, timestamp: Math.floor(Date.now() / 1000) };
  const body = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    api_key: apiKey,
    signature: signParams(params, apiSecret),
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${UPLOAD_KINDS[kind].resourceType}/destroy`, {
    method: "POST",
    body,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Cloudinary delete failed (${res.status}).`);
  const json = (await res.json()) as { result?: string };
  if (json.result !== "ok" && json.result !== "not found") throw new Error("Cloudinary delete failed.");
}
