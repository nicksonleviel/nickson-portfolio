import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getFirebaseAdminEnv } from "@/lib/env";

/**
 * Firebase Admin SDK, initialized once per server process.
 *
 * The Admin SDK bypasses Firestore Security Rules. Every caller must perform
 * its own administrator authorization before using these handles.
 */
function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  const env = getFirebaseAdminEnv();
  if (!env) throw new Error("Firebase Admin is not configured.");
  return initializeApp({
    credential: cert({ projectId: env.projectId, clientEmail: env.clientEmail, privateKey: env.privateKey }),
    projectId: env.projectId,
  });
}

export function adminAuth(): Auth {
  return getAuth(app());
}

// settings() may be called once per Firestore instance. The flag lives on globalThis
// so dev hot reloads do not call it a second time.
const flags = globalThis as unknown as { __firestoreConfigured?: boolean };

export function adminDb(): Firestore {
  const db = getFirestore(app());
  if (!flags.__firestoreConfigured) {
    // Optional fields (for example an unset image width) are omitted instead of rejected.
    db.settings({ ignoreUndefinedProperties: true });
    flags.__firestoreConfigured = true;
  }
  return db;
}
