import type { ApiClient } from "#client/api-client";

export const getHealth = (api: ApiClient) => api.get<{ status: string }>("/health");
