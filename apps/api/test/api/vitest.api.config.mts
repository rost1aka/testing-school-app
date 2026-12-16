import { defineConfig } from "vitest/config";
import { API_TEST_WORKERS } from "#test/env";

export default defineConfig({
  // Vite 8's transform (Oxc) emits decorator metadata because the tsconfig sets
  // emitDecoratorMetadata; Nest's constructor injection depends on it. Vite 7
  // and older transform with esbuild, which drops it: keep vite at ^8.
  resolve: { tsconfigPaths: true },
  test: {
    include: ["test/api/**/*.api.spec.ts"],
    pool: "forks",
    maxWorkers: API_TEST_WORKERS,
    globalSetup: ["test/api/setup/global-setup.ts"],
    setupFiles: ["test/api/setup/worker-setup.ts"],
    // vi.stubEnv (cookie-security specs) is undone after every test.
    unstubEnvs: true,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
