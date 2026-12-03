import { UPLOAD_KINDS, type UploadKind } from "@/lib/cloudinary/kinds";

export type UploadedAsset = { publicId: string; kind: UploadKind };

export class UploadError extends Error {}

/** Checks the file against the same rules the server signs, so errors appear before any upload starts. */
export function validateFile(file: File, kind: UploadKind): string | null {
  const rule = UPLOAD_KINDS[kind];
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!(rule.formats as readonly string[]).includes(ext)) return `Use ${rule.formats.join(", ").toUpperCase()}.`;
  if (file.size === 0) return "The file is empty.";
  if (file.size > rule.maxBytes) return `Larger than ${Math.round(rule.maxBytes / 1024 / 1024)} MB.`;
  return null;
}

/** Which kind a dropped file is, from its extension. */
export function kindOf(file: File): UploadKind | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  for (const kind of Object.keys(UPLOAD_KINDS) as UploadKind[]) {
    if ((UPLOAD_KINDS[kind].formats as readonly string[]).includes(ext)) return kind;
  }
  return null;
}

type Signature = { apiKey: string; uploadUrl: string; fields: Record<string, string> };

/**
 * Uploads straight to Cloudinary with a server-signed request. Progress is reported
 * as a percentage and the upload can be cancelled through the AbortSignal.
 */
export async function uploadToCloudinary(
  file: File,
  kind: UploadKind,
  opts: { onProgress: (percent: number) => void; signal: AbortSignal },
): Promise<UploadedAsset> {
  const invalid = validateFile(file, kind);
  if (invalid) throw new UploadError(invalid);

  const signRes = await fetch("/api/media/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind }),
    signal: opts.signal,
  });
  if (signRes.status === 503) throw new UploadError("Cloudinary is not configured.");
  if (!signRes.ok) throw new UploadError("Could not start the upload. Sign in again and retry.");
  const sig = (await signRes.json()) as Signature;

  return new Promise<UploadedAsset>((resolve, reject) => {
    const form = new FormData();
    form.set("api_key", sig.apiKey);
    for (const [k, v] of Object.entries(sig.fields)) form.set(k, v);
    form.set("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", sig.uploadUrl);
    xhr.upload.onprogress = (e) => e.lengthComputable && opts.onProgress((e.loaded / e.total) * 100);
    xhr.onerror = () => reject(new UploadError("Network error during upload."));
    xhr.onabort = () => reject(new UploadError("Upload cancelled."));
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText) as { public_id?: string; error?: { message?: string } };
        if (xhr.status >= 200 && xhr.status < 300 && json.public_id) resolve({ publicId: json.public_id, kind });
        else reject(new UploadError(json.error?.message ?? "Upload was rejected."));
      } catch {
        reject(new UploadError("Unexpected response from the upload service."));
      }
    };
    opts.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(form);
  });
}
