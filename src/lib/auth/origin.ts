import "server-only";

/**
 * CSRF protection for state-changing Route Handlers. (Server Actions are
 * already checked by Next.js.) A request is accepted only when the browser
 * says it came from this site.
 */
export function isSameOrigin(request: Request): boolean {
  const allowed = new Set<string>([new URL(request.url).origin]);
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (configured) {
    try {
      allowed.add(new URL(configured).origin);
    } catch {
      // Ignore an invalid configured URL. The request origin still applies.
    }
  }
  const origin = request.headers.get("origin");
  if (origin) return allowed.has(origin);
  // No Origin header: only a same-origin fetch is acceptable.
  return request.headers.get("sec-fetch-site") === "same-origin";
}
