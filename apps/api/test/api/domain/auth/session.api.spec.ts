import { describe, expect, test } from "vitest";
import { findSetCookie, setCookieValue } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { issueSession } from "@test/api/state/auth.state";
import { createUser } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/auth/session.md
describe("POST /auth/refresh", () => {
  test("SESS-01: rotates the refresh token", async () => {
    const { refreshToken } = await issueSession(await createUser());

    const res = await createApi().request({ method: "POST", url: "/auth/refresh", cookies: { refresh_token: refreshToken } });

    expect(res.status).toBe(200);
    expect(setCookieValue(res, "refresh_token")).not.toBe(refreshToken);
  });

  test("SESS-02: a refresh token that was never issued returns 401", async () => {
    const res = await createApi().request({
      method: "POST",
      url: "/auth/refresh",
      cookies: { refresh_token: "0".repeat(64) },
    });

    expect(res.status).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  test("SESS-03: clears the session cookies", async () => {
    const { accessToken, refreshToken } = await issueSession(await createUser());
    const api = createApi();
    api.setToken(accessToken);

    const res = await api.request({ method: "POST", url: "/auth/logout", cookies: { refresh_token: refreshToken } });

    expect(res.status).toBe(204);
    expect(findSetCookie(res, "access_token")).toMatch(/^access_token=;/);
  });
});
