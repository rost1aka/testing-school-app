# Testing guide

This project has four levels of automated tests: unit tests, run under
Jest; API tests and component tests, run under Vitest; and browser tests,
run under Playwright. This guide covers what each is
for, the exact commands to run them, how to read a validation failure, and
how to recognise a test that passes without actually proving anything.

## The four levels

### Unit tests

Unit tests exercise pure logic with no I/O: no network, no database, no
filesystem. They live next to the code they test, as `src/**/*.spec.ts`
inside `apps/api`, and as `src/**/*.spec.ts` inside `packages/shared`.
Reach for a unit test when the thing you're checking is a function of its
inputs — a validation schema, a password hash, a token expiry calculation,
an error-formatting helper.

Run the whole unit suite for the API:

```bash
pnpm --filter @school/api test
```

Run the shared package's unit suite:

```bash
pnpm --filter @school/shared test
```

### API tests

API tests exercise anything that crosses HTTP or touches the database: the
real NestJS application, wired exactly as `main.ts` wires it
(`src/configure-app.ts`), running in the test process against a real
Postgres. Reach for one of these when the behaviour you're checking only
exists once the pieces are wired together — a route returning the right
status code, a cookie being set, a row actually persisting, one user being
unable to reach another user's data.

Run the whole API suite:

```bash
pnpm --filter @school/api test:api
```

The only prerequisite is a running Docker daemon: the suite starts its own
Postgres container (testcontainers), migrates a template database with the
project's real migrations, and clones one database per Vitest worker from
it, so the files run in parallel without seeing each other's rows. It needs
neither `docker compose up` nor `apps/api/.env`. If testcontainers reports
`Could not find a working container runtime strategy` (OrbStack, Colima,
rootless Docker), point it at the socket the Docker CLI uses:

```bash
export DOCKER_HOST=$(docker context inspect --format '{{.Endpoints.docker.Host}}')
```

#### Layout

```
apps/api/test/
├── env.ts                  # the only place tests read process.env; imported as #test/env
├── tsconfig.json           # @src/* and @test/* aliases; `pnpm --filter @school/api typecheck:test`
└── api/
    ├── vitest.api.config.mts
    ├── setup/              # container + template + per-worker DBs; app bootstrap with DI overrides
    ├── data/               # request payload factories
    ├── state/              # native builders that register their own cleanup
    │   └── sql/            # straight-to-database fallbacks, each naming the native method it lacks
    └── domain/<domain>/<feature>.api.spec.ts
packages/api-client/        # @school/api-client: the one ApiClient (supertest) + request functions
docs/test-cases/<domain>/<feature>.md   # the scenarios each spec implements
```

#### How a test is written

- **State comes from the app's own services**, taken from the running app's
  DI container: `createUser()` calls `AuthService.register`, `createAddress()`
  calls `UsersService.createAddress`, `fileReport()` calls
  `ReportsService.create`. A test never writes rows with Prisma itself.
  Where the app has no method for something (it never deletes a user and
  never creates a product), a named fallback in `state/sql/` does it, with a
  `// native:` comment saying what is missing.
- **Sessions are issued natively**: `api.setToken(await issueToken(user))`
  signs the client in through the `access_token` cookie. Signing in over
  HTTP happens only in the specs of the auth endpoints themselves.
- **Each test builds its own state and cleans up after itself.** Builders
  register an undo step; the steps run last-in-first-out when the test
  finishes, also when it fails, and a failing undo step fails the test. When
  the request under test creates something, the spec registers its cleanup
  right after the call, before any `expect`. No `beforeAll` seeding, no
  shared fixtures.
- **The action under test is one `api.request(...)`** on a fresh
  `createApi()` client, which never throws, so status codes, cookies and
  error bodies can be asserted directly. Mutations also assert the stored
  result through a native read (`findProfile`, `findAddresses`, `findCart`,
  `findReport`), and on 401/403 that nothing changed.
- **List tests look only at data they created**: a category of their own, a
  unique search term, or their own ids. Never assert a global count.
- **Mail is faked through DI.** `MailService` is the app's only external
  service; the suite replaces it, and `sentResetMailTo(email)` reads what
  the app would have sent. No Maildev is involved.
- **Imports use aliases**, never relative paths: `@src/*` for application
  code, `@test/*` for test code, `#test/env`, and `@school/api-client`.
  `pnpm lint:tests` enforces it.
- Every spec names its scenarios with stable IDs (`CART-07: …`), listed in
  `docs/test-cases/<domain>/<feature>.md`. Change the doc and the spec in
  the same commit.

### Running a single file

Each script passes extra arguments through to its runner, so a path or
pattern after the script narrows the run:

```bash
pnpm --filter @school/api test -- crypto.util.spec.ts
pnpm --filter @school/api test:api test/api/domain/cart
pnpm --filter @school/api test:api -t "CART-07"
```

### Reading a `fieldErrors` response

Every error response from the API has the same shape:

```json
{ "code": "VALIDATION_FAILED", "message": "Check the highlighted fields", "fieldErrors": { "email": ["Invalid email"] } }
```

`code` is a stable machine-readable string, `message` is safe to show a
person, and `fieldErrors` is `null` for every error except a validation
failure. When it isn't `null`, it's an object keyed by field name (dotted
path for nested fields), where each value is an array of the messages that
field failed. A test asserting on a validation failure should assert on
the specific key and message in `fieldErrors`, not just on the status code
— the status code alone doesn't tell you which field, or why.

### Component tests

Component tests exercise a single React component in isolation: rendering,
user interaction, and how per-field errors are displayed — with no server
behind it. They live in `apps/web/tests/` as `*.test.tsx` and run under
Vitest with Testing Library. Reach for a component test when the thing
you're checking is how a piece of UI renders or responds to interaction —
a field showing its error message, a button disabling itself while a
submission is in flight, a form clearing after a successful save. Query
elements the way a user or assistive technology would: by label and by
role, not by test id — a query that only passes because of a `data-testid`
attribute doesn't tell you whether the markup is actually usable.

Run the whole component suite:

```bash
pnpm --filter @school/web test
```

### Browser tests

Browser tests drive a real browser against the running application. They
live in `e2e/` as `*.spec.ts` and run under Playwright. Reach for a
browser test when the behaviour you're checking only exists once a real
browser is involved — a flow that spans more than one page, a redirect
back to the page that required sign-in, a cookie surviving navigation.
Assertions should be web-first — `expect(locator).toBeVisible()`,
`expect(page).toHaveURL(...)` and similar, which retry until they pass or
time out — rather than a fixed `sleep`, which either wastes time waiting
for something that already happened or races something that hasn't.

The browser suite drives the real application rather than a mock, so
before you run it the API must be up on port 4000, the web app on port
3000, and the database must hold its seeded data — start each server in
its own terminal and seed the database first:

```bash
pnpm db:reset
```

```bash
pnpm dev
```

```bash
pnpm --filter @school/web dev
```

Then run the suite:

```bash
pnpm --filter @school/e2e test
```

## Tests that pass without proving anything

A test suite that's green tells you nothing by itself. The question that
matters is: if the code under test were wrong, would this test fail? A
test that would still pass against broken code is worse than no test,
because it looks like coverage without providing any. Two patterns produce
this reliably.

### Asserting on the mock instead of the result

```ts
// Proves only that the function was called — not that it did the right thing.
it("charges the customer", async () => {
  const charge = jest.spyOn(paymentGateway, "charge");
  await checkout(cart);
  expect(charge).toHaveBeenCalled();
});
```

`charge` could throw away its arguments, charge the wrong amount, or charge
the wrong customer, and this test would still pass — it only checks that
the function was invoked, never what it did or what came back. Assert on
the observable outcome instead: the arguments the dependency was actually
called with, or, better, the effect of the call.

```ts
it("charges the customer the cart total", async () => {
  const charge = jest.spyOn(paymentGateway, "charge");
  await checkout(cart);
  expect(charge).toHaveBeenCalledWith(cart.customerId, cart.total);
});
```

### Computing the expected value with the same helper the code under test uses

```ts
// expected and actual are computed the same way, so a bug in
// applyDiscount can never make this test fail.
it("applies the discount to the order total", () => {
  const expected = applyDiscount(order.subtotal, order.discountRate);
  expect(order.total).toEqual(expected);
});
```

If `applyDiscount` has a bug — wrong rounding, a swapped operand — both
sides of the assertion share the same bug, and they still match. Compute
the expectation independently, ideally from a fixed value that doesn't
depend on the implementation:

```ts
it("applies the discount to the order total", () => {
  // subtotal 20.00, discountRate 0.25 — worked out by hand, not by calling
  // the function under test.
  expect(order.total).toEqual(15.0);
});
```
