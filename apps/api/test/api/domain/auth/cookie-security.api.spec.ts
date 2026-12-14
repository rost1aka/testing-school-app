import { describe, expect, test, vi } from "vitest";
import { findSetCookie, setCookieValue } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { issueSession } from "@test/api/state/auth.state";
import { createProduct } from "@test/api/state/catalogue.state";
import { registerCleanup } from "@test/api/state/cleanup";
import { deleteGuestCart } from "@test/api/state/sql/cart.sql";
import { createUser } from "@test/api/state/users.state";

// Source of truth for docs/test-cases/auth/cookie-security.md
// The app reads CROSS_SITE_COOKIES per request. vi.stubEnv sets it for one
// test only (unstubEnvs in the config restores it afterwards).
const crossSite = () => vi.stubEnv("CROSS_SITE_COOKIES", "true");
const sameSite = () => vi.stubEnv("CROSS_SITE_COOKIES", undefined);

async function signInCookies(): Promise<string[]> {
  const user = await createUser();
  const res = await createApi().request({ method: "POST", url: "/auth/login", body: { email: user.email, password: user.password } });
  expect(res.status).toBe(200);
  return res.setCookies;
}

describe("session cookie security attributes", () => {
  test("COOKIE-01: SameSite=None and Secure when the web app is on another site", async () => {
    crossSite();

    const cookies = await signInCookies();

    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) {
      expect(cookie).toMatch(/SameSite=None/i);
      expect(cookie).toMatch(/;\s*Secure/i);
    }
  });

  test("COOKIE-02: the signed-out cart's cookie gets the same attributes", async () => {
    crossSite();
    const product = await createProduct({ name: "Cookie case", priceCents: 500, stock: 3 });

    const res = await createApi().request({ method: "POST", url: "/cart/items", body: { productId: product.id, quantity: 1 } });
    if (findSetCookie(res, "cart_token")) {
      const token = setCookieValue(res, "cart_token");
      registerCleanup("guest cart", () => deleteGuestCart(token));
    }

    expect(res.status).toBe(200);
    // Without this the browser holds the cart's token and never sends it back.
    expect(findSetCookie(res, "cart_token")).toMatch(/SameSite=None/i);
    expect(findSetCookie(res, "cart_token")).toMatch(/;\s*Secure/i);
  });

  test("COOKIE-03: SameSite=Lax and not Secure for same-site local development", async () => {
    sameSite();

    const cookies = await signInCookies();

    expect(cookies).toHaveLength(2);
    for (const cookie of cookies) {
      expect(cookie).toMatch(/SameSite=Lax/i);
      expect(cookie).not.toMatch(/;\s*Secure/i);
    }
  });

  test("COOKIE-04: signing out clears the cookies with the attributes they were set with", async () => {
    crossSite();
    const { accessToken, refreshToken } = await issueSession(await createUser());
    const api = createApi();
    api.setToken(accessToken);

    const res = await api.request({ method: "POST", url: "/auth/logout", cookies: { refresh_token: refreshToken } });

    expect(res.status).toBe(204);
    expect(res.setCookies).toHaveLength(2);
    for (const cookie of res.setCookies) {
      // A browser only replaces a cookie whose attributes match, so a Lax
      // clear-cookie would leave the None cookie, and the session, in place.
      expect(cookie).toMatch(/SameSite=None/i);
      expect(cookie).toMatch(/;\s*Secure/i);
    }
  });
});
