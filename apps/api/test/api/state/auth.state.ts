import { UserProfile } from "@src/users/users.service";
import { AuthService } from "@src/auth/auth.service";
import { getService, sentResetMailTo } from "@test/api/setup/app";

// Sessions are issued natively, the way a sign-in issues them. HTTP sign-in
// appears only in the specs of the auth endpoints themselves. The refresh
// token row is removed with its user.

/** An access token for `user`: pass it to api.setToken(). */
export async function issueToken(user: Pick<UserProfile, "id" | "role">): Promise<string> {
  return (await issueSession(user)).accessToken;
}

/** Both tokens a sign-in issues, for the session specs that need a refresh token. */
export function issueSession(
  user: Pick<UserProfile, "id" | "role">,
): Promise<{ accessToken: string; refreshToken: string }> {
  return getService(AuthService).issueTokens(user.id, user.role);
}

/** A live password-reset token for `user`, requested through AuthService and read from the fake outbox. */
export async function issueResetToken(user: Pick<UserProfile, "email">): Promise<string> {
  await getService(AuthService).requestPasswordReset(user.email);
  const mail = sentResetMailTo(user.email).at(-1);
  if (!mail) throw new Error(`AuthService.requestPasswordReset sent no mail to ${user.email}`);
  return mail.token;
}
