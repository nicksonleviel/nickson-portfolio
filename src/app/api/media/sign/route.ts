import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminAction } from "@/lib/auth/admin";
import { isSameOrigin } from "@/lib/auth/origin";
import { createUploadSignature } from "@/lib/cloudinary/api";
import { getCloudinaryEnv } from "@/lib/cloudinary/config";
import { UPLOAD_KIND_IDS } from "@/lib/cloudinary/kinds";

const bodySchema = z.object({ kind: z.enum(UPLOAD_KIND_IDS as [string, ...string[]]) });
const noStore = { "Cache-Control": "no-store" };

/**
 * Issues a short-lived, signed set of upload parameters. Only the administrator
 * can call this. The response contains the public API key and a signature, never the API secret.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore });
  if (await assertAdminAction()) return NextResponse.json({ error: "Not authorized" }, { status: 401, headers: noStore });
  if (!getCloudinaryEnv()) return NextResponse.json({ error: "Cloudinary is not configured." }, { status: 503, headers: noStore });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400, headers: noStore });

  return NextResponse.json(createUploadSignature(parsed.data.kind as (typeof UPLOAD_KIND_IDS)[number]), { headers: noStore });
}
