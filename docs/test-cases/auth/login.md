# POST /auth/login

Source of truth: `apps/api/test/api/domain/auth/login.api.spec.ts`

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| LOGIN-01 | Correct email and password | 200; an `access_token` cookie is set | AUTH-03 |
| LOGIN-02 | Correct email, wrong password | 401 | AUTH-04 |
