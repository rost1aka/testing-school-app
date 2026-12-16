import { execFileSync } from "node:child_process";
import * as path from "node:path";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { Client } from "pg";
import type { TestProject } from "vitest/node";

export const TEMPLATE_DB = "api_template";
export const workerDbName = (poolId: number | string): string => `api_w${poolId}`;

export interface DbServer {
  host: string;
  port: number;
  user: string;
  password: string;
}

export interface ApiTestInfra {
  db: DbServer;
}

declare module "vitest" {
  export interface ProvidedContext {
    apiTestInfra: ApiTestInfra;
  }
}

export const databaseUrl = (db: DbServer, name: string): string =>
  `postgresql://${encodeURIComponent(db.user)}:${encodeURIComponent(db.password)}@${db.host}:${db.port}/${name}`;

/**
 * Once per run: start Postgres, migrate a template DB with the project's real
 * Prisma migrations, then clone one DB per worker up front (concurrent clones
 * of one template fail with 55006). No seeds: every test builds its own state.
 */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  // The same major version docker-compose.yml and CI run.
  const pg = await new PostgreSqlContainer("postgres:16-alpine").start();
  const db: DbServer = { host: pg.getHost(), port: pg.getPort(), user: pg.getUsername(), password: pg.getPassword() };

  const admin = new Client({ ...db, database: pg.getDatabase() });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${TEMPLATE_DB}`);

  // `prisma migrate deploy` exits when it is done, so no connection to the
  // template is left open (Postgres refuses to clone a template in use).
  const apiRoot = path.resolve(import.meta.dirname, "..", "..", "..");
  execFileSync(path.join(apiRoot, "node_modules", ".bin", "prisma"), ["migrate", "deploy"], {
    cwd: apiRoot,
    env: { ...process.env, DATABASE_URL: databaseUrl(db, TEMPLATE_DB) },
    stdio: "pipe",
  });

  for (let poolId = 1; poolId <= project.config.maxWorkers; poolId++) {
    await admin.query(`CREATE DATABASE ${workerDbName(poolId)} TEMPLATE ${TEMPLATE_DB}`);
  }
  await admin.end();

  project.provide("apiTestInfra", { db });
  return async () => {
    await pg.stop();
  };
}
