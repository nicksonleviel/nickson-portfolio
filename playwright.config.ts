import { defineConfig, devices } from "@playwright/test";

const PORT = 3187;
const baseURL = `http://localhost:${PORT}`;

/**
 * Smoke checks against the built-in sample data. The sample mode only exists in
 * development, so these run on `next dev`. Real credentials in .env.local are
 * blanked out here: the tests can never reach your Firebase or Cloudinary account.
 */
export default defineConfig({
  testDir: "tests/e2e",
  // One shared in-memory store, so tests run one at a time.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  // A retry would start from the half-changed store of the failed attempt.
  retries: 0,
  // The first visit to each page compiles it.
  timeout: 90_000,
  expect: { timeout: 20_000 },
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { ...devices["Desktop Chrome"], baseURL, trace: "retain-on-failure" },
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: baseURL,
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      CONTENT_SOURCE: "mock",
      NEXT_PUBLIC_SITE_URL: baseURL,
      FIREBASE_PROJECT_ID: "",
      FIREBASE_CLIENT_EMAIL: "",
      FIREBASE_PRIVATE_KEY: "",
      ADMIN_UID: "",
      CLOUDINARY_CLOUD_NAME: "",
      CLOUDINARY_API_KEY: "",
      CLOUDINARY_API_SECRET: "",
    },
  },
});
