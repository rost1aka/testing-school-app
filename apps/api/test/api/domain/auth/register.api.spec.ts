import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { findSetCookie } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { registerCleanup } from "@test/api/state/cleanup";
import { deleteUser } from "@test/api/state/sql/users.sql";
import { createUser, findProfile } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/auth/register.md
const registerRequest = (body: unknown) => ({ method: "POST" as const, url: "/auth/register", body });

const newAccount = () => ({ email: `new-${randomUUID()}@test.local`, password: "Password123!", name: "New User" });

/** The action under test creates a user: register its removal before any expect. */
function cleanUpRegistered(body: { id?: string } | undefined): void {
  const id = body?.id;
  if (id) registerCleanup("registered user", () => deleteUser(id));
}

describe("POST /auth/register", () => {
  describe("happy path", () => {
    test("REG-01: creates the account and sets both session cookies, HttpOnly", async () => {
      const account = newAccount();

      const res = await createApi().request<{ id: string }>(registerRequest(account));
      cleanUpRegistered(res.body);

      expect(res.status).toBe(201);
      const access = findSetCookie(res, "access_token");
      const refresh = findSetCookie(res, "refresh_token");
      expect(access).toMatch(/HttpOnly/);
      expect(refresh).toMatch(/HttpOnly/);
      expect(await findProfile(res.body.id)).toMatchObject({ email: account.email, name: account.name, role: "USER" });
    });

    test("REG-02: never returns the password hash", async () => {
      const res = await createApi().request<{ id: string }>(registerRequest(newAccount()));
      cleanUpRegistered(res.body);

      expect(res.status).toBe(201);
      expect(res.text).not.toContain("$2");
    });
  });

  describe("validation", () => {
    test("REG-03: a weak password returns 400 with an error against the password field", async () => {
      const res = await createApi().request<{ id?: string; fieldErrors: Record<string, string[]> }>(
        registerRequest({ ...newAccount(), password: "weak" }),
      );
      cleanUpRegistered(res.body);

      expect(res.status).toBe(400);
      expect(res.body.fieldErrors.password.length).toBeGreaterThan(0);
    });
  });

  describe("conflicts", () => {
    test("REG-04: an email that is already registered returns 409 EMAIL_TAKEN", async () => {
      const existing = await createUser();

      const res = await createApi().request<{ id?: string; code: string }>(
        registerRequest({ ...newAccount(), email: existing.email }),
      );
      cleanUpRegistered(res.body);

      expect(res.status).toBe(409);
      expect(res.body.code).toBe("EMAIL_TAKEN");
    });
  });
});
