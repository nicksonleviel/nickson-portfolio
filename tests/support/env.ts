import { vi } from "vitest";

export const ADMIN_UID = "admin-uid";

/** Placeholder credentials. Enough for the code to believe Firebase is configured; they open nothing. */
export function stubFirebaseEnv() {
  vi.stubEnv("CONTENT_SOURCE", "");
  vi.stubEnv("FIREBASE_PROJECT_ID", "demo-portfolio");
  vi.stubEnv("FIREBASE_CLIENT_EMAIL", "test@demo-portfolio.iam.gserviceaccount.com");
  vi.stubEnv("FIREBASE_PRIVATE_KEY", "not-a-real-key");
  vi.stubEnv("ADMIN_UID", ADMIN_UID);
}

export function clearFirebaseEnv() {
  for (const name of ["CONTENT_SOURCE", "FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "ADMIN_UID"]) vi.stubEnv(name, "");
}
