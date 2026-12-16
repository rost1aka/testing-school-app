import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { AuthService } from "@src/auth/auth.service";
import { createApi, getService, sentResetMailTo } from "@test/api/setup/app";
import { issueResetToken } from "@test/api/state/auth.state";
import { createUser } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/auth/password-reset.md
describe("POST /auth/forgot-password", () => {
  test("RESET-01: a known address gets 202 and one reset mail", async () => {
    const user = await createUser();

    const res = await createApi().request({ method: "POST", url: "/auth/forgot-password", body: { email: user.email } });

    expect(res.status).toBe(202);
    expect(sentResetMailTo(user.email)).toHaveLength(1);
  });

  test("RESET-02: an unknown address gets the same 202 and no mail", async () => {
    const email = `nobody-${randomUUID()}@test.local`;

    const res = await createApi().request({ method: "POST", url: "/auth/forgot-password", body: { email } });

    expect(res.status).toBe(202);
    expect(sentResetMailTo(email)).toHaveLength(0);
  });
});

describe("POST /auth/reset-password", () => {
  test("RESET-03: a valid token sets the new password", async () => {
    const user = await createUser();
    const token = await issueResetToken(user);

    const res = await createApi().request({
      method: "POST",
      url: "/auth/reset-password",
      body: { token, password: "BrandNewPass1" },
    });

    expect(res.status).toBe(204);
    await expect(getService(AuthService).login({ email: user.email, password: "BrandNewPass1" })).resolves.toMatchObject({
      userId: user.id,
    });
  });

  test("RESET-04: a token that was never issued returns 400", async () => {
    const res = await createApi().request({
      method: "POST",
      url: "/auth/reset-password",
      body: { token: "0".repeat(64), password: "BrandNewPass1" },
    });

    expect(res.status).toBe(400);
  });
});
