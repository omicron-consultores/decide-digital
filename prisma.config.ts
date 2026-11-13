// Configuración de Prisma 7 (reemplaza la sección "prisma" de package.json).
// Prisma 7 no lee .env por sí solo: lo cargamos aquí explícitamente.
//
// Nota: desde Prisma 7.10, `prisma init` genera este archivo como `prisma7.config.ts`
// para no chocar con el formato de Prisma 8 (que solo acepta `prisma.config.ts`).
// Mantenemos `prisma.config.ts` (ver docs/pasos/paso-03); si algún día se migra a
// Prisma 8, este archivo debe renombrarse o reescribirse.
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    // En Prisma 7 el seed NO se ejecuta solo: correr `npx prisma db seed`.
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
