import type { MailService } from "@src/mail/mail.service";

export interface SentResetMail {
  to: string;
  token: string;
}

/**
 * Stands in for MailService, the app's only external service. Records what
 * would have been sent; a test reads only the mail sent to the address it
 * created itself.
 */
export class FakeMailService implements Pick<MailService, "sendPasswordReset"> {
  readonly sent: SentResetMail[] = [];

  async sendPasswordReset(email: string, token: string): Promise<void> {
    this.sent.push({ to: email, token });
  }
}
