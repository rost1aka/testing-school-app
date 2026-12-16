import { INestApplication } from "@nestjs/common";
import cookieParser from "cookie-parser";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";

/**
 * The HTTP wiring every running instance of the app gets: cookie parsing, the
 * error envelope, and CORS for the web app. `main.ts` calls it, and so does
 * the API test suite, so the two cannot drift apart.
 */
export function configureApp<T extends INestApplication>(app: T): T {
  app.use(cookieParser());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableCors({ origin: process.env.APP_URL, credentials: true });
  return app;
}
