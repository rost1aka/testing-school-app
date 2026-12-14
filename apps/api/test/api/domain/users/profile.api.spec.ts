import { describe, expect, test } from "vitest";
import { createApi } from "@test/api/setup/app";
import { issueToken } from "@test/api/state/auth.state";
import { createUser, findProfile, TestUser } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/users/profile.md
async function signedIn(user: TestUser) {
  const api = createApi();
  api.setToken(await issueToken(user));
  return api;
}

describe("GET /users/me", () => {
  describe("happy path", () => {
    test("PROF-01: returns the signed-in user's profile without the hash", async () => {
      const user = await createUser();
      const api = await signedIn(user);

      const res = await api.request<Record<string, unknown>>({ method: "GET", url: "/users/me" });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: user.id, email: user.email, name: user.name, phone: null, role: "USER" });
      expect(res.body.passwordHash).toBeUndefined();
    });
  });

  describe("authentication", () => {
    test("PROF-02: no session returns 401", async () => {
      const res = await createApi().request({ method: "GET", url: "/users/me" });

      expect(res.status).toBe(401);
    });

    test("PROF-03: an invalid token returns 401", async () => {
      const api = createApi();
      api.setToken("invalid");

      const res = await api.request({ method: "GET", url: "/users/me" });

      expect(res.status).toBe(401);
    });
  });
});

describe("PATCH /users/me", () => {
  describe("happy path", () => {
    test("PROF-04: updates only the supplied fields", async () => {
      const user = await createUser({ name: "Sam Sample" });
      const api = await signedIn(user);

      const res = await api.request({ method: "PATCH", url: "/users/me", body: { phone: "+41 44 000" } });

      expect(res.status).toBe(200);
      expect(await findProfile(user.id)).toMatchObject({ phone: "+41 44 000", name: "Sam Sample", email: user.email });
    });
  });

  describe("authentication", () => {
    test("PROF-05: no session returns 401 and changes nothing", async () => {
      const user = await createUser();

      const res = await createApi().request({ method: "PATCH", url: "/users/me", body: { phone: "+41 44 000" } });

      expect(res.status).toBe(401);
      expect(await findProfile(user.id)).toMatchObject({ phone: null });
    });
  });
});

describe("GET /users/:id", () => {
  test("PROF-06: returns your own profile by id", async () => {
    const user = await createUser();
    const api = await signedIn(user);

    const res = await api.request({ method: "GET", url: `/users/${user.id}` });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: user.id, email: user.email });
  });
});
