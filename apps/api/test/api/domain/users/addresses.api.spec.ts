import { describe, expect, test } from "vitest";
import type { AddressDto } from "@school/api-client";
import { createApi } from "@test/api/setup/app";
import { issueToken } from "@test/api/state/auth.state";
import { registerCleanup } from "@test/api/state/cleanup";
import {
  createAddress,
  createUser,
  findAddresses,
  homeAddress,
  removeAddressIfPresent,
  TestUser,
} from "@test/api/state/users.state";

// Source of truth for docs/test-cases/users/addresses.md
const workAddress = homeAddress({ label: "Work", line1: "2 Bahnhofstrasse", postalCode: "8001" });

async function signedIn(user: TestUser) {
  const api = createApi();
  api.setToken(await issueToken(user));
  return api;
}

/** POST /users/me/addresses creates an address: register its removal before any expect. */
function cleanUpCreated(owner: TestUser, body: { id?: string } | undefined): void {
  const id = body?.id;
  if (id) registerCleanup("created address", () => removeAddressIfPresent(owner.id, id));
}

describe("GET /users/me/addresses", () => {
  test("ADDR-01: lists only your own addresses", async () => {
    const sam = await createUser();
    const dana = await createUser();
    const samsHome = await createAddress(sam, homeAddress());
    await createAddress(dana, workAddress);
    const api = await signedIn(sam);

    const res = await api.request<AddressDto[]>({ method: "GET", url: "/users/me/addresses" });

    expect(res.status).toBe(200);
    expect(res.body.map((address) => address.id)).toEqual([samsHome.id]);
  });

  test("ADDR-02: no session returns 401", async () => {
    const res = await createApi().request({ method: "GET", url: "/users/me/addresses" });

    expect(res.status).toBe(401);
  });
});

describe("POST /users/me/addresses", () => {
  test("ADDR-03: the first address becomes the default", async () => {
    const sam = await createUser();
    const api = await signedIn(sam);

    const res = await api.request<AddressDto>({ method: "POST", url: "/users/me/addresses", body: homeAddress() });
    cleanUpCreated(sam, res.body);

    expect(res.status).toBe(201);
    expect(res.body.isDefault).toBe(true);
    expect(await findAddresses(sam)).toMatchObject([{ id: res.body.id, isDefault: true }]);
  });

  test("ADDR-04: a new default address demotes the previous one", async () => {
    const sam = await createUser();
    const first = await createAddress(sam, homeAddress());
    const api = await signedIn(sam);

    const res = await api.request<AddressDto>({
      method: "POST",
      url: "/users/me/addresses",
      body: { ...workAddress, isDefault: true },
    });
    cleanUpCreated(sam, res.body);

    expect(res.status).toBe(201);
    const saved = await findAddresses(sam);
    // USER-04: "at most one default address" is only half the clause. Asserting
    // the demotion alone would still pass if the new address never became the
    // default either, leaving the user with none.
    expect(saved.find((address) => address.id === first.id)?.isDefault).toBe(false);
    expect(saved.find((address) => address.id === res.body.id)?.isDefault).toBe(true);
    expect(saved.filter((address) => address.isDefault)).toHaveLength(1);
  });
});

describe("PATCH /users/me/addresses/:id", () => {
  test("ADDR-05: another user's address returns 403 and stays unchanged", async () => {
    const sam = await createUser();
    const dana = await createUser();
    const samsHome = await createAddress(sam, homeAddress());
    const api = await signedIn(dana);

    const res = await api.request<{ code: string }>({
      method: "PATCH",
      url: `/users/me/addresses/${samsHome.id}`,
      body: { label: "Hacked" },
    });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
    expect(await findAddresses(sam)).toMatchObject([{ id: samsHome.id, label: "Home" }]);
  });
});

describe("DELETE /users/me/addresses/:id", () => {
  test("ADDR-06: deletes your own address", async () => {
    const sam = await createUser();
    const samsHome = await createAddress(sam, homeAddress());
    const api = await signedIn(sam);

    const res = await api.request({ method: "DELETE", url: `/users/me/addresses/${samsHome.id}` });

    expect(res.status).toBe(204);
    expect(await findAddresses(sam)).toEqual([]);
  });
});
