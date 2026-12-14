import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { resolveView } from "@/lib/analytics/paths";
import { REF_CODE } from "@/lib/analytics/ref";
import { clientKey, isBot, optedOut, overDailyCap, rateLimited } from "@/lib/analytics/guards";
import { isSameOrigin } from "@/lib/auth/origin";
import { getAnalyticsWriter } from "@/repositories";
import { getPublishedContent } from "@/services/published";

const bodySchema = z.object({
  path: z.string().min(1).max(200),
  // A malformed code is dropped. The page view itself still counts.
  ref: z.string().regex(REF_CODE).optional().catch(undefined),
  visit: z.boolean().optional().catch(undefined),
});
const ignored = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * Counts one page view. Public on purpose (visitors are not signed in), so it
 * accepts very little: a same-site request carrying a path and, for visitors who
 * arrived through an application link, that link's code. It never stores an address,
 * browser detail, cookie or visitor identifier. It only adds one to the daily counter
 * of a known public page, and to the totals of a link the administrator created.
 *
 * Every "ignored" case answers 204 so the endpoint does not reveal why.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  // Visitors who opt out, crawlers and scripts are not counted.
  if (optedOut(request.headers) || isBot(request.headers.get("user-agent"))) return ignored();
  if (rateLimited(clientKey(request.headers)) || overDailyCap()) return ignored();

  const raw = await request.text();
  if (raw.length > 1000) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  let json: unknown = null;
  try {
    json = JSON.parse(raw);
  } catch {
    // Not JSON: rejected below with the same answer as any other invalid body.
  }
  const body = bodySchema.safeParse(json);
  if (!body.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  // Admin pages and previews never reach a counter.
  const target = resolveView(body.data.path);
  if (!target) return ignored();

  // Only a published site with analytics switched on is counted.
  const published = await getPublishedContent();
  if (!published || !published.content.siteConfig.analyticsEnabled) return ignored();
  // A project counter exists only for a project that is actually public.
  if (target.slug && !published.content.projects.some((p) => p.slug === target.slug && p.visibility === "visible")) return ignored();

  try {
    const writer = await getAnalyticsWriter();
    const { ref, visit } = body.data;
    await Promise.all([writer.recordView(target), ref && writer.recordLinkView(ref, { visit: !!visit, slug: target.slug })]);
  } catch {
    console.error("[analytics] could not record a view");
  }
  return ignored();
}
