# Session cookie security attributes

Source of truth: `apps/api/test/api/domain/auth/cookie-security.api.spec.ts`

`CROSS_SITE_COOKIES=true` is how a deployment says the web app is served from another site.

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| COOKIE-01 | Sign in with `CROSS_SITE_COOKIES=true` | Both session cookies are `SameSite=None; Secure` | AUTH-03 |
| COOKIE-02 | A signed-out visitor adds to the cart with `CROSS_SITE_COOKIES=true` | The `cart_token` cookie is `SameSite=None; Secure` | |
| COOKIE-03 | Sign in with `CROSS_SITE_COOKIES` unset | Both session cookies are `SameSite=Lax` and not `Secure` | AUTH-03 |
| COOKIE-04 | Log out with `CROSS_SITE_COOKIES=true` | 204; both cookies are cleared with `SameSite=None; Secure` | AUTH-09 |
