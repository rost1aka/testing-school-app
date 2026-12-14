import { describe, expect, test } from "vitest";
import { currentDatabase } from "@test/api/state/sql/database.sql";
import { VITEST_POOL_ID } from "#test/env";

// Source of truth for docs/test-cases/platform/isolation.md
describe("test infrastructure", () => {
  test("ISO-01: the worker's app is connected to the worker's own database", async () => {
    expect(await currentDatabase()).toBe(`api_w${VITEST_POOL_ID}`);
  });
});
