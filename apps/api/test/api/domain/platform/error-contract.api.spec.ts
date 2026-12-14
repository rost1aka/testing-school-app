import { describe, expect, test } from "vitest";
import { createApi } from "@test/api/setup/app";

// Source of truth for docs/test-cases/platform/error-contract.md
// docs/testing-guide.md promises that every error response has the shape
// { code, message, fieldErrors }. A malformed JSON body fails inside Express's
// body parser, before any Nest route, pipe or filter, so it is the easiest
// place for that promise to break unnoticed.
describe("error contract", () => {
  test("ERR-01: a malformed JSON body gets the documented error envelope", async () => {
    const res = await createApi().request<{ code: string; message: string; fieldErrors: unknown }>({
      method: "POST",
      url: "/auth/login",
      headers: { "Content-Type": "application/json" },
      body: '{"email": "sam@example.com",',
    });

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(Object.keys(res.body).sort()).toEqual(["code", "fieldErrors", "message"]);
    expect(res.body.code).toEqual(expect.any(String));
    expect(res.body.code.length).toBeGreaterThan(0);
    expect(res.body.message).toEqual(expect.any(String));
    expect(res.body.fieldErrors).toBeNull();
    // No HTML error page, and no internals: no stack trace, no filesystem path.
    expect(res.text).not.toMatch(/<html/i);
    expect(res.text).not.toContain("    at ");
    expect(res.text).not.toContain("node_modules");
  });
});
