// Falla el build si un componente de cliente importa este módulo:
// el cliente de base de datos nunca debe llegar al navegador.
import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

/**
 * Cliente Prisma base (único por proceso).
 *
 * NO usar directamente en módulos ni pantallas: el acceso a datos de negocio
 * pasa por `tenantDb(ctx)` (src/server/tenant-db.ts, punto 1.3).
 *
 * Patrón singleton: en desarrollo Next.js recarga los módulos en cada cambio;
 * sin guardar el cliente en `globalThis` se abriría un pool de conexiones nuevo
 * en cada recarga hasta agotar las conexiones de PostgreSQL.
 */
function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Falta la variable de entorno DATABASE_URL.");
  }
  // Prisma 7 exige un adaptador de driver: PrismaPg usa el paquete `pg`.
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
