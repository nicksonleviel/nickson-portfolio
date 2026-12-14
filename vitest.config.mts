import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (p: string) => fileURLToPath(new URL(p, import.meta.url));

const alias = {
  "@": path("./src"),
  "server-only": path("./tests/support/server-only.ts"),
};

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        resolve: { alias },
        test: { name: "unit", environment: "node", include: ["tests/unit/**/*.test.ts"], unstubEnvs: true, server: { deps: { inline: ["next-intl"] } } },
      },
      {
        // Needs the Firestore emulator. Run it with `npm run test:firestore`.
        resolve: { alias },
        test: {
          name: "firestore",
          environment: "node",
          include: ["tests/firestore/**/*.test.ts"],
          globalSetup: ["tests/firestore/global-setup.ts"],
          setupFiles: ["tests/firestore/setup.ts"],
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
