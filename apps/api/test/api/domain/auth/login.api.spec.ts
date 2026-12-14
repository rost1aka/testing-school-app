import { describe, expect, test } from "vitest";
import { findSetCookie } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { createUser } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/auth/login.md
const loginRequest = (body: { email: string; password: string }) => ({
  method: "POST" as const,
  url: "/auth/login",
  body,
});

describe("POST /auth/login", () => {
  describe("happy path", () => {
    test("LOGIN-01: correct credentials sign in and set the access token cookie", async () => {
      const user = await createUser();

      const res = await createApi().request(loginRequest({ email: user.email, password: user.password }));

      expect(res.status).toBe(200);
      expect(findSetCookie(res, "access_token")).toBeDefined();
    });
  });

  describe("authentication", () => {
    test("LOGIN-02: a wrong password returns 401", async () => {
      const user = await createUser();

      const res = await createApi().request(loginRequest({ email: user.email, password: "WrongPassword1" }));

      expect(res.status).toBe(401);
    });
  });
});
