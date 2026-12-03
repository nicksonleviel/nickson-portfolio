import { notFound } from "next/navigation";

// This route exists only to produce the styled 404, so there is no UI to validate.
export const instant = false;

/** Catch-all so unknown public URLs render the styled not-found page inside the layout. */
export default function CatchAll() {
  notFound();
}
