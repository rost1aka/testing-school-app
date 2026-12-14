import { randomUUID } from "node:crypto";
import { Address } from "@prisma/client";
import { AddressInput, RegisterInput } from "@school/shared";
import { AuthService } from "@src/auth/auth.service";
import { UserProfile, UsersService } from "@src/users/users.service";
import { getService } from "@test/api/setup/app";
import { registerCleanup } from "@test/api/state/cleanup";
import { deleteUser } from "@test/api/state/sql/users.sql";

export type TestUser = UserProfile & { password: string };

/**
 * Creates an account through AuthService.register (the same hashing and
 * defaults a sign-up gets) and registers its removal. Defaults are unique, so
 * tests never collide on the email's unique constraint.
 */
export async function createUser(overrides: Partial<RegisterInput> = {}): Promise<TestUser> {
  const input: RegisterInput = {
    email: `u-${randomUUID()}@test.local`,
    password: `Pw1-${randomUUID()}`,
    name: "Test User",
    ...overrides,
  };
  const { id } = await getService(AuthService).register(input);
  registerCleanup(`user ${id}`, () => deleteUser(id));
  const profile = await findProfile(id);
  return Object.assign(profile, { password: input.password });
}

/** Native read: UsersService.getProfile (throws NOT_FOUND for an unknown id). */
export function findProfile(id: string): Promise<UserProfile> {
  return getService(UsersService).getProfile(id);
}

export function homeAddress(overrides: Partial<AddressInput> = {}): AddressInput {
  return { label: "Home", line1: "1 Main St", city: "Zurich", postalCode: "8000", country: "CH", ...overrides };
}

/** Adds an address through UsersService.createAddress (default-address rules included). */
export async function createAddress(
  owner: Pick<UserProfile, "id">,
  overrides: Partial<AddressInput> = {},
): Promise<Address> {
  const users = getService(UsersService);
  const address = await users.createAddress(owner.id, homeAddress(overrides));
  registerCleanup(`address ${address.id}`, () => removeAddressIfPresent(owner.id, address.id));
  return address;
}

/** Native read: the owner's addresses, oldest first. */
export function findAddresses(owner: Pick<UserProfile, "id">): Promise<Address[]> {
  return getService(UsersService).listAddresses(owner.id);
}

/**
 * Idempotent undo for an address: the action under test may already have
 * deleted it, and UsersService.deleteAddress answers a missing one with 403.
 */
export async function removeAddressIfPresent(ownerId: string, addressId: string): Promise<void> {
  const users = getService(UsersService);
  if ((await users.listAddresses(ownerId)).some((address) => address.id === addressId)) {
    await users.deleteAddress(ownerId, addressId);
  }
}
