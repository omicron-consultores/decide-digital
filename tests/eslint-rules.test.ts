import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

/**
 * Guardianes de ESLint (spec 1.3, reglas 6 y 7): se lintea código de ejemplo
 * como si estuviera en una ruta concreta del proyecto, sin crear archivos.
 */
const eslint = new ESLint({ cwd: process.cwd() });

async function restrictedImportErrors(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages
    .filter((m) => m.ruleId === "no-restricted-imports")
    .map((m) => m.message);
}

const IMPORT_DB = `import { prisma } from "@/server/db";\nexport const x = prisma;\n`;

describe("ESLint — regla 6: cliente Prisma base", () => {
  it("falla si una pantalla de src/app/ importa @/server/db", async () => {
    const errors = await restrictedImportErrors(IMPORT_DB, "src/app/(app)/page.tsx");
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/tenantDb/);
  });

  it("falla en un módulo de negocio, también con ruta relativa", async () => {
    expect(await restrictedImportErrors(IMPORT_DB, "src/server/modules/topics/service.ts")).toHaveLength(1);
    const relative = `import { prisma } from "../db";\nexport const x = prisma;\n`;
    expect(await restrictedImportErrors(relative, "src/server/authz/can.ts")).toHaveLength(1);
  });

  it("se permite en las piezas de sistema listadas en la spec", async () => {
    for (const file of [
      "src/server/tenant-db.ts",
      "src/server/auth/membership.ts",
      "src/server/tenant-pack/apply.ts",
      "src/server/audit/record-audit.ts",
    ]) {
      expect(await restrictedImportErrors(IMPORT_DB, file), file).toEqual([]);
    }
  });
});

describe("ESLint — regla 7: src/ no importa de tenants/", () => {
  it("falla si src/ importa un paquete de cliente (ruta relativa)", async () => {
    const code = `import pack from "../../../tenants/ende-andina/tenant";\nexport const x = pack;\n`;
    expect(await restrictedImportErrors(code, "src/server/modules/topics/service.ts")).toHaveLength(1);
  });

  it("falla incluso en las piezas de sistema de src/", async () => {
    const code = `import pack from "../../../tenants/demo/tenant";\nexport const x = pack;\n`;
    expect(await restrictedImportErrors(code, "src/server/tenant-pack/apply.ts")).toHaveLength(1);
  });

  it("el seed (fuera de src/) sí puede importar tenants/", async () => {
    const code = `import pack from "../tenants/demo/tenant";\nexport const x = pack;\n`;
    expect(await restrictedImportErrors(code, "prisma/seed.ts")).toEqual([]);
  });
});
