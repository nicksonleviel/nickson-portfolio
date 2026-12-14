import "server-only";
import { getContentSource } from "@/lib/env";
import type { AnalyticsStore, LinkStore, PublishedReader, Repositories } from "./types";
export type { Repositories } from "./types";

/** Used when no backend is configured: nothing is published, writes are refused. */
const unconfiguredPublished: PublishedReader = {
  async getPublished() {
    return null;
  },
};

/** What the public site reads. Only ever the active published version. */
export async function getPublishedReader(): Promise<PublishedReader> {
  const source = getContentSource();
  if (source === "mock") return (await import("./mock/mock-repository")).getMockRepository();
  if (source === "firestore") return (await import("./firestore/firestore-repository")).getFirestoreRepository();
  return unconfiguredPublished;
}

/** Full repository for the admin area. Callers must have verified administrator authorization first. */
export async function getRepositories(): Promise<Repositories> {
  const source = getContentSource();
  if (source === "mock") return (await import("./mock/mock-repository")).getMockRepository();
  if (source === "firestore") return (await import("./firestore/firestore-repository")).getFirestoreRepository();
  throw new Error("No content backend is configured.");
}

/** The only repository the public analytics endpoint may use: it can add to counters and nothing else. */
export async function getAnalyticsWriter(): Promise<Pick<AnalyticsStore, "recordView"> & Pick<LinkStore, "recordLinkView">> {
  const source = getContentSource();
  if (source === "mock") return (await import("./mock/mock-repository")).getMockRepository();
  if (source === "firestore") return (await import("./firestore/firestore-repository")).getFirestoreRepository();
  return { async recordView() {}, async recordLinkView() {} };
}
