# API test cases

One document per API spec in `apps/api/test/api/`. Each row is one test; its
ID is the prefix of the test's name, and stays stable once published. The
**Covers** column cites the clause of [`docs/spec.md`](../spec.md) the test
checks, where there is one.

Edit the document and the spec in the same commit.

| Domain | Document | Spec |
|---|---|---|
| auth | [register.md](auth/register.md) | `domain/auth/register.api.spec.ts` |
| auth | [login.md](auth/login.md) | `domain/auth/login.api.spec.ts` |
| auth | [session.md](auth/session.md) | `domain/auth/session.api.spec.ts` |
| auth | [password-reset.md](auth/password-reset.md) | `domain/auth/password-reset.api.spec.ts` |
| auth | [cookie-security.md](auth/cookie-security.md) | `domain/auth/cookie-security.api.spec.ts` |
| users | [profile.md](users/profile.md) | `domain/users/profile.api.spec.ts` |
| users | [addresses.md](users/addresses.md) | `domain/users/addresses.api.spec.ts` |
| catalogue | [products.md](catalogue/products.md) | `domain/catalogue/products.api.spec.ts` |
| catalogue | [categories.md](catalogue/categories.md) | `domain/catalogue/categories.api.spec.ts` |
| cart | [cart.md](cart/cart.md) | `domain/cart/cart.api.spec.ts` |
| reports | [uap-reports.md](reports/uap-reports.md) | `domain/reports/uap-reports.api.spec.ts` |
| platform | [health.md](platform/health.md) | `domain/platform/health.api.spec.ts` |
| platform | [error-contract.md](platform/error-contract.md) | `domain/platform/error-contract.api.spec.ts` |
| platform | [isolation.md](platform/isolation.md) | `setup/isolation.api.spec.ts` |
| platform | [cleanup.md](platform/cleanup.md) | `state/cleanup.api.spec.ts` |
