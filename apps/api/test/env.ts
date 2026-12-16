import { cleanEnv, num } from "envalid";

// The only place the API tests read process.env. Import each variable by its
// own name: `import { VITEST_POOL_ID } from "#test/env"`.
export const { API_TEST_WORKERS, VITEST_POOL_ID } = cleanEnv(process.env, {
  API_TEST_WORKERS: num({ default: 4 }),
  VITEST_POOL_ID: num({ default: 1 }), // set by Vitest in each worker: 1..maxWorkers
});
