import "server-only";

/**
 * Content source selection.
 *
 * - "mock": development-only in-memory prototype store. Refused in any
 *   production build so fabricated sample content can never reach visitors.
 * - "firestore": real backend. Selected automatically when the Firebase Admin
 *   variables are present.
 * - "unconfigured": nothing is published and every admin operation is refused.
 */
export type ContentSource = "mock" | "firestore" | "unconfigured";

export type FirebaseAdminEnv = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
  adminUid: string;
};

const REQUIRED_ADMIN_VARS = ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY", "ADMIN_UID"] as const;

/** Names (never values) of required server variables that are empty. */
export function missingFirebaseEnv(): string[] {
  return REQUIRED_ADMIN_VARS.filter((name) => !process.env[name]?.trim());
}

/** Returns the Admin SDK credentials, or null when anything is missing. */
export function getFirebaseAdminEnv(): FirebaseAdminEnv | null {
  if (missingFirebaseEnv().length > 0) return null;
  return {
    projectId: process.env.FIREBASE_PROJECT_ID!.trim(),
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL!.trim(),
    // The key is stored on one line with literal \n sequences.
    privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n").replace(/^"|"$/g, ""),
    adminUid: process.env.ADMIN_UID!.trim(),
  };
}

export function getContentSource(): ContentSource {
  if (process.env.CONTENT_SOURCE === "mock" && process.env.NODE_ENV !== "production") return "mock";
  return getFirebaseAdminEnv() ? "firestore" : "unconfigured";
}

export function isPrototypeMode(): boolean {
  return getContentSource() === "mock";
}
