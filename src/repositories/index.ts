import "server-only";
import { getContentSource } from "@/lib/env";
import type { PublishedReader, Repositories } from "./types";

export type { Repositories } from "./types";

/** Used when no backend is configured: nothing is published, writes are refused. */
const unconfiguredPublished: PublishedReader = {
  async getPublished() {
    return null;
  },
};

export async function getPublishedReader(): Promise<PublishedReader> {
  if (getContentSource() === "mock") return (await import("./mock/mock-repository")).getMockRepository();
  return unconfiguredPublished;
}

/** Full repository for the admin area. Throws when no backend is configured. */
export async function getRepositories(): Promise<Repositories> {
  if (getContentSource() === "mock") return (await import("./mock/mock-repository")).getMockRepository();
  throw new Error("No content backend is configured. Firestore is added in Phase 2.");
}
