# POST /auth/forgot-password, POST /auth/reset-password

Source of truth: `apps/api/test/api/domain/auth/password-reset.api.spec.ts`

Mail is faked through DI; the tests read what the app would have sent to their own address.

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| RESET-01 | Forgot password for a registered address | 202; exactly one reset mail sent to it | AUTH-10 |
| RESET-02 | Forgot password for an unknown address | 202; no mail sent | AUTH-10 |
| RESET-03 | Reset with a live token | 204; the new password signs in | AUTH-07 |
| RESET-04 | Reset with a token that was never issued | 400 | AUTH-07 |
