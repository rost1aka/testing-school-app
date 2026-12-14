# POST /auth/refresh, POST /auth/logout

Source of truth: `apps/api/test/api/domain/auth/session.api.spec.ts`

The session is issued natively (`AuthService.issueTokens`), not by signing in over HTTP.

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| SESS-01 | Refresh with a live refresh token | 200; a new `refresh_token` cookie, different from the one presented | AUTH-05 |
| SESS-02 | Refresh with a token that was never issued | 401 | AUTH-05 |
| SESS-03 | Log out with a live session | 204; the `access_token` cookie is cleared | AUTH-09 |
