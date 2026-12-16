# Test infrastructure: per-worker databases

Source of truth: `apps/api/test/api/setup/isolation.api.spec.ts`

| ID | Scenario | Expected |
|---|---|---|
| ISO-01 | The app in a Vitest worker queries its database name | `api_w<VITEST_POOL_ID>`: the worker's own clone, not `apps/api/.env`'s database |
