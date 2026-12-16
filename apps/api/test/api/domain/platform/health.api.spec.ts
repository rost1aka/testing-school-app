import { describe, expect, test } from "vitest";
import { createApi } from "@test/api/setup/app";

// Source of truth for docs/test-cases/platform/health.md
describe("GET /health", () => {
  test("HEALTH-01: reports ok", async () => {
    const res = await createApi().request({ method: "GET", url: "/health" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});
