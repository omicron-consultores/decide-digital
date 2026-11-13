/**
 * Seed: carga los paquetes de cliente de `tenants/*`. Idempotente.
 * Ejecutar con `npx prisma db seed` (Prisma 7 no lo ejecuta solo tras migrar).
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { applyTenantPack } from "../src/server/tenant-pack/apply";
import type { TenantPack } from "../src/server/tenant-pack/types";
import demo from "../tenants/demo/tenant";
import endeAndina from "../tenants/ende-andina/tenant";

const packs: TenantPack[] = [demo, endeAndina];

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Falta la variable de entorno DATABASE_URL.");
  }
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    for (const pack of packs) {
      await applyTenantPack(prisma, pack);
      console.log(`✔ Cliente "${pack.tenant.slug}" aplicado.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
