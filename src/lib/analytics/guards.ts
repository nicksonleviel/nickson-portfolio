import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** Crawlers, link-preview fetchers, scripts and headless browsers. They are not readers, so they are not counted. */
const BOT_PATTERN =
  /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|embedly|curl|wget|python|node-fetch|axios|go-http|java\/|okhttp|libwww|httpclient|monitor|uptime|scrapy|phantom|selenium|playwright|puppeteer/i;

export function isBot(userAgent: string | null): boolean {
  return !userAgent || userAgent.length < 10 || BOT_PATTERN.test(userAgent);
}

/** True when the browser asks not to be tracked (Do Not Track or Global Privacy Control). */
export function optedOut(headers: Headers): boolean {
  return headers.get("dnt") === "1" || headers.get("sec-gpc") === "1";
}

/**
 * Abuse protection: a small per-address limit kept only in this server's memory.
 * The address is hashed with a random salt that changes on every restart and is
 * never written to the database or logs.
 */
const salt = randomBytes(16).toString("hex");
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 40;
const buckets = new Map<string, { count: number; resetAt: number }>();

export function clientKey(headers: Headers): string {
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update(salt + ip).digest("hex").slice(0, 16);
}

/** Returns true when this client is over the limit and the event should be dropped. */
export function rateLimited(key: string, now = Date.now()): boolean {
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    if (buckets.size > 5000) buckets.clear();
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  bucket.count += 1;
  return bucket.count > MAX_PER_WINDOW;
}

/** A second, global brake: stops one server instance recording more than this many views a day. */
const DAILY_CAP = 5000;
let dayStamp = "";
let dayCount = 0;

export function overDailyCap(now = new Date()): boolean {
  const day = now.toISOString().slice(0, 10);
  if (day !== dayStamp) {
    dayStamp = day;
    dayCount = 0;
  }
  dayCount += 1;
  return dayCount > DAILY_CAP;
}
