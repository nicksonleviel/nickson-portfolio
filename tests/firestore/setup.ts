import { generateKeyPairSync } from "node:crypto";

/*
 * These tests erase the database between runs, so they must never reach a real
 * project. They refuse to start without the emulator, and every credential is
 * replaced with a throwaway one for the offline "demo-" project.
 */
const host = process.env.FIRESTORE_EMULATOR_HOST ?? "";
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(host)) {
  throw new Error("The Firestore emulator is not running. Use `npm run test:firestore`.");
}

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

Object.assign(process.env, {
  CONTENT_SOURCE: "",
  FIREBASE_PROJECT_ID: "demo-portfolio",
  FIREBASE_CLIENT_EMAIL: "test@demo-portfolio.iam.gserviceaccount.com",
  FIREBASE_PRIVATE_KEY: privateKey,
  ADMIN_UID: "admin-uid",
});
