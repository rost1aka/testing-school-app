import type { ApiResponse } from "#client/api-client";

/** The `Set-Cookie` line the response sets for `name`, attributes included; undefined when it sets none. */
export function findSetCookie(res: Pick<ApiResponse, "setCookies">, name: string): string | undefined {
  return res.setCookies.find((line) => line.startsWith(`${name}=`));
}

/** The value the response sets for cookie `name` (without attributes); throws when it sets none. */
export function setCookieValue(res: Pick<ApiResponse, "setCookies">, name: string): string {
  const line = findSetCookie(res, name);
  if (line === undefined) {
    throw new Error(`No ${name} cookie in ${JSON.stringify(res.setCookies)}`);
  }
  return line.slice(name.length + 1).split(";")[0];
}
