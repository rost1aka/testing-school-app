# GET /users/me, PATCH /users/me, GET /users/:id

Source of truth: `apps/api/test/api/domain/users/profile.api.spec.ts`

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| PROF-01 | Signed in, read own profile | 200; id, email, name, phone, role; no `passwordHash` | USER-01, AUTH-02 |
| PROF-02 | No session | 401 | USER-02 |
| PROF-03 | Invalid access token | 401 | USER-02 |
| PROF-04 | Patch only `phone` | 200; phone stored, name and email unchanged | USER-03 |
| PROF-05 | Patch without a session | 401; profile unchanged | USER-02 |
| PROF-06 | Read own profile by id | 200; that profile | USER-02 |
