import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import { toApiContent } from "@/lib/api/content";
import { checkApiKey } from "@/lib/api/key";
import { getPublishedContent } from "@/services/published";

// Responses may be kept by the app that asked, never by a shared cache.
const HEADERS = { "Cache-Control": "private, no-cache", Vary: "Authorization" };
const fail = (status: number, error: string, extra?: Record<string, string>) =>
  Response.json({ error }, { status, headers: { ...HEADERS, "Cache-Control": "no-store", ...extra } });

/**
 * The published content as JSON, for the owner's own apps. Read-only, and it reads
 * through the same function as the website, so drafts, hidden projects, application
 * links and analytics cannot be reached from here. See docs/api.md.
 */
export async function GET(request: NextRequest) {
  const access = checkApiKey(request.headers);
  if (access === "disabled") return fail(404, "Not found");
  if (access === "denied") return fail(401, "Missing or wrong API key", { "WWW-Authenticate": "Bearer" });

  const locale = request.nextUrl.searchParams.get("locale") ?? routing.defaultLocale;
  if (!hasLocale(routing.locales, locale)) return fail(400, "locale must be en or id");

  const published = await getPublishedContent();
  if (!published) return fail(503, "Nothing is published yet");

  const body = JSON.stringify(toApiContent(published, locale));
  const etag = `"${createHash("sha256").update(body).digest("base64url").slice(0, 27)}"`;
  // Proxies may mark the tag as weak (W/) when they compress the response.
  const known = (request.headers.get("if-none-match") ?? "").split(",").map((t) => t.trim().replace(/^W\//, ""));
  if (known.includes(etag)) return new Response(null, { status: 304, headers: { ...HEADERS, ETag: etag } });
  return new Response(body, { headers: { ...HEADERS, ETag: etag, "Content-Type": "application/json; charset=utf-8" } });
}
