# /users/me/addresses

Source of truth: `apps/api/test/api/domain/users/addresses.api.spec.ts`

| ID | Scenario | Expected | Covers |
|---|---|---|---|
| ADDR-01 | Two users each have an address; one lists | 200; only their own address | USER-04 |
| ADDR-02 | List without a session | 401 | USER-04 |
| ADDR-03 | Create the first address | 201; it is the default | USER-04 |
| ADDR-04 | Create a second address with `isDefault: true` | 201; the new one is the default, the first is not, exactly one default | USER-04 |
| ADDR-05 | Patch another user's address | 403 `FORBIDDEN`; the address is unchanged | USER-04 |
| ADDR-06 | Delete own address | 204; the address is gone | USER-04 |
