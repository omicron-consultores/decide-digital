import { execFileSync } from "node:child_process";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { TEST_DATABASE_NAME, requireTestDatabaseUrl } from "./helpers/test-database";

/**
 * Preparación global (una vez por ejecución de Vitest):
 * 1. Crea la base `decide_test` en el mismo contenedor Postgres si no existe.
 * 2. Aplica las migraciones con `prisma migrate deploy`.
 *
 * Nunca `migrate reset`: Prisma lo bloquea desde agentes de IA y además borraría
 * todo. Los datos de cada test se limpian con TRUNCATE (tests/setup.ts).
 *
 * Nota: el globalSetup corre en el proceso principal de Vitest, donde `test.env`
 * todavía no está aplicado; por eso se lee de `project.config.env`.
 */
export default async function setup(project: {
  config: { env: Record<string, string | undefined> };
}): Promise<void> {
  process.env.DATABASE_URL = project.config.env.DATABASE_URL;
  const testUrl = requireTestDatabaseUrl();

  await ensureDatabaseExists(testUrl);

  execFileSync("npx", ["prisma", "migrate", "deploy"], {
    // dotenv (prisma.config.ts) no sobrescribe variables ya definidas:
    // la DATABASE_URL de test gana sobre la de .env.
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: "pipe",
  });
}

async function ensureDatabaseExists(testUrl: string): Promise<void> {
  // Conexión a la base de mantenimiento `postgres` del mismo servidor.
  const maintenanceUrl = new URL(testUrl);
  maintenanceUrl.pathname = "/postgres";
  const admin = new PrismaClient({
    adapter: new PrismaPg({ connectionString: maintenanceUrl.toString() }),
  });
  try {
    const rows = await admin.$queryRaw<{ exists: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = ${TEST_DATABASE_NAME}) AS "exists"`;
    if (!rows[0]?.exists) {
      // Nombre fijo y validado (no viene de una entrada externa).
      await admin.$executeRawUnsafe(`CREATE DATABASE "${TEST_DATABASE_NAME}"`);
    }
  } finally {
    await admin.$disconnect();
  }
}
