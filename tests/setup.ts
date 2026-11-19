import { afterAll, beforeEach } from "vitest";

import { prisma } from "@/server/db";

import { requireTestDatabaseUrl } from "./helpers/test-database";

// Antes de tocar nada: confirmar que estamos en decide_test.
requireTestDatabaseUrl();

/**
 * Vacía TODAS las tablas de la base de prueba antes de cada test (menos la
 * tabla de control de migraciones). CASCADE resuelve el orden de las claves
 * foráneas. La lista se lee de PostgreSQL: una tabla nueva queda incluida sola.
 */
beforeEach(async () => {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
});

afterAll(async () => {
  await prisma.$disconnect();
});
