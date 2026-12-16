import { INestApplication, Type } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { ApiClient } from "@school/api-client";
import { AppModule } from "@src/app.module";
import { configureApp } from "@src/configure-app";
import { MailService } from "@src/mail/mail.service";
import { FakeMailService, SentResetMail } from "@test/api/setup/fake-mail";

let app: INestApplication | undefined;
let mail: FakeMailService | undefined;

/** External services are replaced through DI; everything else is the real app. */
export async function bootstrapTestApp(): Promise<void> {
  mail = new FakeMailService();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(MailService)
    .useValue(mail)
    .compile();
  app = configureApp(moduleRef.createNestApplication({ logger: false }));
  await app.init();
}

export async function closeTestApp(): Promise<void> {
  await app?.close();
  app = undefined;
  mail = undefined;
}

export function getApp(): INestApplication {
  if (!app) throw new Error("Test app is not bootstrapped (see test/api/setup/worker-setup.ts)");
  return app;
}

/** Native methods: any provider of the running app (services, JwtService, ...). */
export function getService<T>(token: Type<T> | string | symbol): T {
  return getApp().get<T>(token as Type<T>, { strict: false });
}

/** A fresh client per test, bound in-process to the app's HTTP server. */
export function createApi(): ApiClient {
  return new ApiClient(getApp().getHttpServer());
}

/** Password-reset mail the app sent to `email`, oldest first. */
export function sentResetMailTo(email: string): SentResetMail[] {
  if (!mail) throw new Error("Test app is not bootstrapped (see test/api/setup/worker-setup.ts)");
  return mail.sent.filter((message) => message.to === email);
}
