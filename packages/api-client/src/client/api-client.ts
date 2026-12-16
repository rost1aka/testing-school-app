import type { Server } from "node:http";
import request from "supertest";

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiRequest {
  method: HttpMethod;
  url: string;
  /** A value is sent as JSON; a string is sent as-is (malformed-body cases set Content-Type themselves). */
  body?: unknown;
  query?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
  /** Extra cookies for this request (`cart_token`, `refresh_token`), sent alongside the session cookie. */
  cookies?: Record<string, string>;
}

export interface ApiResponse<T = unknown> {
  status: number;
  body: T;
  /** The raw body text, for assertions on what is *not* in it (HTML pages, stack traces). */
  text: string;
  headers: Record<string, string>;
  /** Every `Set-Cookie` line of the response, attributes included. */
  setCookies: string[];
}

export type RequestOptions = Omit<ApiRequest, "method" | "url" | "body">;

export class ApiError extends Error {
  constructor(
    readonly method: HttpMethod,
    readonly url: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`${method} ${url} -> ${status}: ${JSON.stringify(body)}`);
    this.name = "ApiError";
  }
}

/** The cookie the API reads the session from (JwtAuthGuard): this backend has no Authorization header. */
const SESSION_COOKIE = "access_token";

/**
 * Generic HTTP transport. Knows the target, prefix, the session cookie and the
 * error shape, nothing about resources. Target: an http.Server (in-process API
 * tests) or a base URL (E2E against a running environment).
 *
 * This API answers with the resource itself, not a `{ data }` envelope, so the
 * typed helpers return the body as-is.
 */
export class ApiClient {
  private token: string | undefined;
  private readonly prefix: string;

  constructor(
    private readonly target: string | Server,
    options: { prefix?: string } = {},
  ) {
    this.prefix = options.prefix ?? "";
  }

  /** Signs every later request in as the token's user, through the `access_token` cookie. */
  setToken(token?: string): void {
    this.token = token;
  }

  /** Raw response: use for status-code, header and negative-case assertions. Never throws on 4xx/5xx. */
  async request<T = unknown>(req: ApiRequest): Promise<ApiResponse<T>> {
    const method = req.method.toLowerCase() as "get" | "post" | "put" | "patch" | "delete";
    let call = request(this.target)[method](`${this.prefix}${req.url}`);
    const cookies = {
      ...(this.token ? { [SESSION_COOKIE]: this.token } : {}),
      ...req.cookies,
    };
    const cookieHeader = Object.entries(cookies).map(([name, value]) => `${name}=${value}`);
    if (cookieHeader.length) call = call.set("Cookie", cookieHeader);
    if (req.headers) call = call.set(req.headers);
    if (req.query) call = call.query(req.query);
    if (req.body !== undefined) call = call.send(req.body as object);
    const res = await call;
    const setCookie = res.headers["set-cookie"] as unknown as string[] | string | undefined;
    return {
      status: res.status,
      body: res.body as T,
      text: res.text,
      headers: res.headers as Record<string, string>,
      setCookies: setCookie === undefined ? [] : ([] as string[]).concat(setCookie),
    };
  }

  get<T>(url: string, opts?: RequestOptions): Promise<T> {
    return this.unwrap<T>({ ...opts, method: "GET", url });
  }

  post<T>(url: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    return this.unwrap<T>({ ...opts, method: "POST", url, body });
  }

  put<T>(url: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    return this.unwrap<T>({ ...opts, method: "PUT", url, body });
  }

  patch<T>(url: string, body?: unknown, opts?: RequestOptions): Promise<T> {
    return this.unwrap<T>({ ...opts, method: "PATCH", url, body });
  }

  /** Some DELETEs here answer with a body (the cart as it now stands), so it is returned like the others. */
  delete<T = void>(url: string, opts?: RequestOptions): Promise<T> {
    return this.unwrap<T>({ ...opts, method: "DELETE", url });
  }

  private async unwrap<T>(req: ApiRequest): Promise<T> {
    const res = await this.request<T>(req);
    if (res.status >= 400) throw new ApiError(req.method, req.url, res.status, res.body);
    return res.body;
  }
}
