import "reflect-metadata";
import { afterAll, beforeAll, inject } from "vitest";
import { bootstrapTestApp, closeTestApp } from "@test/api/setup/app";
import { databaseUrl, workerDbName } from "@test/api/setup/global-setup";
import { VITEST_POOL_ID } from "#test/env";

// Each worker talks to its own DB, cloned in global-setup. The app under test
// reads its config from process.env, so the worker writes it there before the
// app boots; tests themselves import from #test/env. These values win over
// apps/api/.env, which nothing in the test run loads.
const { db } = inject("apiTestInfra");
Object.assign(process.env, {
  DATABASE_URL: databaseUrl(db, workerDbName(VITEST_POOL_ID)),
  JWT_SECRET: "api-test-secret",
  APP_URL: "http://localhost:3000",
  // Mail is replaced through DI (see app.ts); nothing may reach a real SMTP server.
  SMTP_HOST: "",
});

beforeAll(bootstrapTestApp);
afterAll(closeTestApp);
