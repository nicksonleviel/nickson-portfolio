import "server-only";

/**
 * Content source selection.
 *
 * "mock" is a development-only in-memory prototype store. It is refused in any
 * production build so fabricated sample content can never reach visitors.
 */
export type ContentSource = "mock" | "unconfigured";

export function getContentSource(): ContentSource {
  const requested = process.env.CONTENT_SOURCE;
  if (requested === "mock" && process.env.NODE_ENV !== "production") return "mock";
  return "unconfigured";
}

export function isPrototypeMode(): boolean {
  return getContentSource() === "mock";
}
