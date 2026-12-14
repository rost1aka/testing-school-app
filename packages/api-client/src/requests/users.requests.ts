import type { AddressInput, UpdateProfileInput } from "@school/shared";
import type { ApiClient } from "#client/api-client";

/** GET /users/me, as JSON: dates arrive as ISO strings. */
export interface UserProfileDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: "USER" | "ADMIN";
  createdAt: string;
}

export interface AddressDto {
  id: string;
  userId: string;
  label: string;
  line1: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export const getMe = (api: ApiClient) => api.get<UserProfileDto>("/users/me");

export const updateMe = (api: ApiClient, input: UpdateProfileInput) =>
  api.patch<UserProfileDto>("/users/me", input);

export const getUser = (api: ApiClient, id: string) => api.get<UserProfileDto>(`/users/${id}`);

export const listAddresses = (api: ApiClient) => api.get<AddressDto[]>("/users/me/addresses");

export const createAddress = (api: ApiClient, input: AddressInput) =>
  api.post<AddressDto>("/users/me/addresses", input);

export const updateAddress = (api: ApiClient, id: string, input: Partial<AddressInput>) =>
  api.patch<AddressDto>(`/users/me/addresses/${id}`, input);

export const deleteAddress = (api: ApiClient, id: string) => api.delete(`/users/me/addresses/${id}`);
