"use server";

import { z } from "zod";
import { ActionError, runAdminAction } from "@/lib/actions";
import { assertAdminAction } from "@/lib/auth/admin";
import { destroyResource, fetchResource } from "@/lib/cloudinary/api";
import { getUploadMode } from "@/lib/cloudinary/config";
import { UPLOAD_KINDS, type UploadKind } from "@/lib/cloudinary/kinds";
import { getRepositories, type Repositories } from "@/repositories";
import { localizedText, type MediaRef, type Resume } from "@/lib/validation/content";
import { mediaPlaces, mediaUsage } from "@/services/media";
import { uid } from "@/lib/utils";

/**
 * PROTOTYPE media handling: files are held in the dev server's memory as data
 * URLs. Phase 4 replaces this with signed Cloudinary uploads. Video upload is
 * intentionally not available until then.
 */
const MAX_BYTES = 3 * 1024 * 1024;

function sniffImage(b: Uint8Array): "png" | "jpeg" | "webp" | "gif" | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return "gif";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45) return "webp";
  return null;
}

const dim = z.coerce.number().int().positive().max(20000).optional();

export async function uploadMediaAction(formData: FormData) {
  const denied = await assertAdminAction();
  if (denied) return denied;
  // The in-memory data-URL handling below is for the dev prototype only. Real uploads go to Cloudinary.
  if (getUploadMode() !== "prototype") {
    return { ok: false as const, error: "Uploads go straight to Cloudinary. Reload the page and try again." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, error: "No file received." };
  if (file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false as const, error: "Image must be between 1 byte and 3 MB in this prototype." };
  }
  if (file.type.startsWith("video/")) {
    return { ok: false as const, error: "Video uploads are enabled with Cloudinary in Phase 4." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = sniffImage(bytes);
  if (!format) return { ok: false as const, error: "Only PNG, JPEG, WebP and GIF images are accepted." };

  const w = dim.safeParse(formData.get("width"));
  const h = dim.safeParse(formData.get("height"));
  const id = uid("med");
  const url = `data:image/${format};base64,${Buffer.from(bytes).toString("base64")}`;
  const ref: MediaRef = {
    id,
    type: "image",
    url,
    format,
    bytes: file.size,
    width: w.success ? w.data : undefined,
    height: h.success ? h.data : undefined,
    alt: { en: "", id: "" },
  };

  try {
    const repo = await getRepositories();
    await repo.addMedia({
      id,
      name: file.name.slice(0, 120),
      createdAt: new Date().toISOString(),
      ref,
    });
    return { ok: true as const, data: { ref } };
  } catch {
    return { ok: false as const, error: "Upload failed. Nothing was saved." };
  }
}

export async function updateMediaAltAction(input: unknown) {
  return runAdminAction(z.object({ id: z.string().min(1), alt: localizedText }), input, (d, repo) =>
    repo.updateMediaAlt(d.id, d.alt),
  );
}

/** Why one asset was not deleted. "history" can be overridden by confirming. */
type Refusal = { id: string; name: string; reason: "used" | "history" | "cloudinary" | "missing"; places?: string[] };

/**
 * Deletes assets that nothing on the draft or live site uses: the Cloudinary file first, then the
 * library record. Cloudinary goes first so a failed delete leaves the entry in the library to try
 * again, instead of a file nobody can see or remove. A file already gone from Cloudinary counts as deleted.
 */
async function deleteAssets(repo: Repositories, ids: string[], confirmHistory: boolean) {
  const [draft, published, versions, media] = await Promise.all([repo.getDraft(), repo.getPublished(), repo.listVersions(), repo.listMedia()]);
  const history = (await Promise.all(versions.map((v) => repo.getVersion(v.id))))
    .filter((v): v is NonNullable<typeof v> => !!v)
    .map((v) => v.content);
  const cloudinary = getUploadMode() === "cloudinary";
  const deleted: string[] = [];
  const refused: Refusal[] = [];

  for (const id of ids) {
    const asset = media.find((m) => m.id === id);
    if (!asset) {
      refused.push({ id, name: id, reason: "missing" });
      continue;
    }
    const use = mediaUsage(id, draft, published?.content ?? null, history);
    if (use.inDraft || use.inPublished) {
      const places = [...new Set([...mediaPlaces(id, draft), ...(published ? mediaPlaces(id, published.content) : [])])];
      refused.push({ id, name: asset.name, reason: "used", places });
      continue;
    }
    if (use.inHistory && !confirmHistory) {
      refused.push({ id, name: asset.name, reason: "history" });
      continue;
    }
    if (cloudinary && asset.ref.publicId && (asset.ref.type === "image" || asset.ref.type === "video")) {
      try {
        await destroyResource(asset.ref.type, asset.ref.publicId);
      } catch {
        console.error("[media] Cloudinary delete failed for", id);
        refused.push({ id, name: asset.name, reason: "cloudinary" });
        continue;
      }
    }
    await repo.deleteMedia(id);
    deleted.push(id);
  }
  return { deleted, refused };
}

function refusalMessage(r: Refusal): string {
  if (r.reason === "used") return `"${r.name}" is still used${r.places?.length ? ` in ${r.places.join(", ")}` : ""}. Remove it there first.`;
  if (r.reason === "cloudinary") return `Cloudinary could not delete "${r.name}". It is still in the library, so you can try again.`;
  if (r.reason === "missing") return "That asset no longer exists.";
  return `"${r.name}" is used by older published versions. Confirm to delete it anyway.`;
}

export async function deleteMediaAction(input: unknown) {
  return runAdminAction(z.object({ id: z.string().min(1), confirmHistory: z.boolean().default(false) }), input, async ({ id, confirmHistory }, repo) => {
    const { refused } = await deleteAssets(repo, [id], confirmHistory);
    const r = refused[0];
    if (r) throw new ActionError(refusalMessage(r), r.reason === "history" ? { confirmHistory: "required" } : undefined);
  });
}

/** Deletes several assets at once. Assets that cannot go are skipped and reported; the rest are deleted. */
export async function deleteManyMediaAction(input: unknown) {
  return runAdminAction(
    z.object({ ids: z.array(z.string().min(1)).min(1).max(200), confirmHistory: z.boolean().default(false) }),
    input,
    async ({ ids, confirmHistory }, repo) => {
      const { deleted, refused } = await deleteAssets(repo, [...new Set(ids)], confirmHistory);
      return { deleted, refused: refused.map((r) => ({ id: r.id, reason: r.reason, message: refusalMessage(r) })) };
    },
  );
}

const resumeSlot = z.enum(["en", "id"]);

export async function uploadResumeAction(formData: FormData) {
  const denied = await assertAdminAction();
  if (denied) return denied;
  // The in-memory data-URL handling below is for the dev prototype only. Real uploads go to Cloudinary.
  if (getUploadMode() !== "prototype") {
    return { ok: false as const, error: "Uploads go straight to Cloudinary. Reload the page and try again." };
  }

  const slot = resumeSlot.safeParse(formData.get("slot"));
  if (!slot.success) return { ok: false as const, error: "Unknown CV language." };
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, error: "No file received." };
  if (file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false as const, error: "CV must be a PDF up to 3 MB in this prototype." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  if (!isPdf) return { ok: false as const, error: "Only PDF files are accepted." };

  const resume: Resume = {
    fileName: file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "CV.pdf",
    url: `data:application/pdf;base64,${Buffer.from(bytes).toString("base64")}`,
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
  };
  try {
    const repo = await getRepositories();
    await repo.saveResume(slot.data, resume);
    return { ok: true as const, data: undefined };
  } catch {
    return { ok: false as const, error: "Upload failed. Nothing was saved." };
  }
}

export async function removeResumeAction(input: unknown) {
  return runAdminAction(resumeSlot, input, (slot, repo) => repo.saveResume(slot, null));
}

/* ---------------------------------------------------------------- *
 * Cloudinary: register finished uploads
 * The browser uploads directly. The server then asks Cloudinary what was
 * really stored and records that, never what the browser claims.
 * ---------------------------------------------------------------- */

const publicIdFor = (kind: UploadKind) =>
  z
    .string()
    .max(300)
    .regex(/^[A-Za-z0-9._\-\/]+$/)
    .refine((v) => v.startsWith(UPLOAD_KINDS[kind].folder + "/"), "Unexpected folder")
    .refine((v) => !v.includes(".."), "Invalid id");

const safeName = (name: string, fallback: string) => name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || fallback;

const registerMediaSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("image"), publicId: publicIdFor("image"), fileName: z.string().max(200) }),
  z.object({ kind: z.literal("video"), publicId: publicIdFor("video"), fileName: z.string().max(200) }),
]);

export async function registerMediaAction(input: unknown) {
  return runAdminAction(registerMediaSchema, input, async ({ kind, publicId, fileName }, repo) => {
    const resource = await fetchResource(kind, publicId);
    if (!resource) throw new ActionError("The uploaded file was not found. Try uploading again.");
    const id = uid("med");
    const ref: MediaRef = {
      id,
      type: kind,
      url: resource.secure_url,
      publicId: resource.public_id,
      format: resource.format,
      bytes: resource.bytes,
      width: resource.width,
      height: resource.height,
      durationSec: resource.duration,
      alt: { en: "", id: "" },
    };
    await repo.addMedia({
      id,
      name: safeName(fileName, publicId.split("/").pop() ?? "asset"),
      createdAt: resource.created_at ?? new Date().toISOString(),
      ref,
    });
    return { ref };
  });
}

const registerResumeSchema = z.object({
  slot: z.enum(["en", "id"]),
  publicId: publicIdFor("pdf").refine((v) => v.toLowerCase().endsWith(".pdf"), "Not a PDF"),
  fileName: z.string().max(200),
});

export async function registerResumeAction(input: unknown) {
  return runAdminAction(registerResumeSchema, input, async ({ slot, publicId, fileName }, repo) => {
    const resource = await fetchResource("pdf", publicId);
    if (!resource) throw new ActionError("The uploaded file was not found. Try uploading again.");

    // Confirm the file is a real PDF and that Cloudinary will actually deliver it to visitors.
    const probe = await fetch(resource.secure_url, { headers: { Range: "bytes=0-4" }, cache: "no-store" });
    if (probe.status === 401 || probe.status === 403) {
      throw new ActionError(
        "Cloudinary blocks PDF delivery on this account. In Cloudinary, open Settings > Security and enable delivery of PDF and ZIP files, then upload again.",
      );
    }
    const head = new TextDecoder().decode(new Uint8Array(await probe.arrayBuffer()).slice(0, 4));
    if (!probe.ok || head !== "%PDF") throw new ActionError("That file is not a valid PDF.");

    const resume: Resume = {
      fileName: safeName(fileName, "CV.pdf"),
      url: resource.secure_url,
      sizeBytes: resource.bytes,
      uploadedAt: new Date().toISOString(),
    };
    await repo.saveResume(slot, resume);
  });
}
