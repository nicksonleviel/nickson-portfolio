import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const MIN_LENGTH = 32;
const digest = (value: string) => createHash("sha256").update(value).digest();

export type KeyCheck = "ok" | "denied" | "disabled";

/**
 * Checks "Authorization: Bearer <CONTENT_API_KEY>". The API is off until a key of at
 * least 32 characters is set. The key is never accepted in the URL, because addresses
 * end up in logs and browser history.
 */
export function checkApiKey(headers: Headers): KeyCheck {
  const expected = process.env.CONTENT_API_KEY?.trim() ?? "";
  if (expected.length < MIN_LENGTH) return "disabled";
  const given = /^Bearer +(\S+)$/i.exec(headers.get("authorization") ?? "")?.[1] ?? "";
  // Comparing digests takes the same time however much of the key is right.
  return timingSafeEqual(digest(given), digest(expected)) ? "ok" : "denied";
}
