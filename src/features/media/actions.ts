"use server";

import { z } from "zod";
import { ActionError, runAdminAction } from "@/lib/actions";
import { assertAdminAction } from "@/lib/auth/admin";
import { getRepositories } from "@/repositories";
import { localizedText, type Resume } from "@/lib/validation/content";
import { mediaUsage } from "@/services/media";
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

  try {
    const repo = await getRepositories();
    await repo.addMedia({
      id,
      name: file.name.slice(0, 120),
      createdAt: new Date().toISOString(),
      ref: {
        id,
        type: "image",
        url,
        format,
        bytes: file.size,
        width: w.success ? w.data : undefined,
        height: h.success ? h.data : undefined,
        alt: { en: "", id: "" },
      },
    });
    return { ok: true as const, data: { id } };
  } catch {
    return { ok: false as const, error: "Upload failed. Nothing was saved." };
  }
}

export async function updateMediaAltAction(input: unknown) {
  return runAdminAction(z.object({ id: z.string().min(1), alt: localizedText }), input, (d, repo) =>
    repo.updateMediaAlt(d.id, d.alt),
  );
}

export async function deleteMediaAction(input: unknown) {
  return runAdminAction(
    z.object({ id: z.string().min(1), confirmHistory: z.boolean().default(false) }),
    input,
    async ({ id, confirmHistory }, repo) => {
      const [draft, published, versions] = await Promise.all([repo.getDraft(), repo.getPublished(), repo.listVersions()]);
      const history = (await Promise.all(versions.map((v) => repo.getVersion(v.id))))
        .filter((v): v is NonNullable<typeof v> => !!v)
        .map((v) => v.content);
      const use = mediaUsage(id, draft, published?.content ?? null, history);
      if (use.inDraft || use.inPublished) {
        throw new ActionError(
          use.inPublished
            ? "This asset is used by published content. Remove it from your content and publish first."
            : "This asset is used by draft content. Remove it from the draft first.",
        );
      }
      if (use.inHistory && !confirmHistory) {
        throw new ActionError("This image is used by older published versions. Confirm to delete it anyway.", {
          confirmHistory: "required",
        });
      }
      await repo.deleteMedia(id);
    },
  );
}

export async function uploadResumeAction(formData: FormData) {
  const denied = await assertAdminAction();
  if (denied) return denied;

  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false as const, error: "No file received." };
  if (file.size === 0 || file.size > MAX_BYTES) {
    return { ok: false as const, error: "Resume must be a PDF up to 3 MB in this prototype." };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  if (!isPdf) return { ok: false as const, error: "Only PDF files are accepted." };

  const resume: Resume = {
    fileName: file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "resume.pdf",
    url: `data:application/pdf;base64,${Buffer.from(bytes).toString("base64")}`,
    sizeBytes: file.size,
    uploadedAt: new Date().toISOString(),
  };
  try {
    const repo = await getRepositories();
    await repo.saveResume(resume);
    return { ok: true as const, data: undefined };
  } catch {
    return { ok: false as const, error: "Upload failed. Nothing was saved." };
  }
}

export async function removeResumeAction() {
  return runAdminAction(z.undefined(), undefined, (_d, repo) => repo.saveResume(null));
}
