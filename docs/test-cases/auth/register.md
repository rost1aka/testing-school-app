# POST /auth/register

Source of truth: `apps/api/test/api/domain/auth/register.api.spec.ts`

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| REG-01 | A new email, a strong password and a name | 201; `access_token` and `refresh_token` cookies, both `HttpOnly`; the account exists with role `USER` | AUTH-01, AUTH-03 |
| REG-02 | Successful registration | 201; the response contains no bcrypt hash | AUTH-02 |
| REG-03 | Password `weak` | 400; `fieldErrors.password` is not empty | AUTH-01 |
| REG-04 | An email that is already registered | 409 `EMAIL_TAKEN` | AUTH-01 |
