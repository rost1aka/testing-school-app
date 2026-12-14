import type { ForgotPasswordInput, LoginInput, RegisterInput, ResetPasswordInput } from "@school/shared";
import type { ApiClient, RequestOptions } from "#client/api-client";

// One endpoint per function, client first, no assertions. Specs that assert
// status codes or cookies call api.request() directly.

export const register = (api: ApiClient, input: RegisterInput) =>
  api.post<{ id: string }>("/auth/register", input);

export const login = (api: ApiClient, input: LoginInput) => api.post<void>("/auth/login", input);

/** The refresh token travels as a cookie: pass it in `opts.cookies.refresh_token`. */
export const refreshSession = (api: ApiClient, opts: RequestOptions) =>
  api.post<void>("/auth/refresh", undefined, opts);

export const logout = (api: ApiClient, opts?: RequestOptions) =>
  api.post<void>("/auth/logout", undefined, opts);

export const forgotPassword = (api: ApiClient, input: ForgotPasswordInput) =>
  api.post<void>("/auth/forgot-password", input);

export const resetPassword = (api: ApiClient, input: ResetPasswordInput) =>
  api.post<void>("/auth/reset-password", input);
