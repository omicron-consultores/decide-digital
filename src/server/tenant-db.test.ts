import { readFileSync } from "node:fs";

import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/server/db";
import { NotFoundError, TenantMismatchError } from "@/server/errors";
import { TENANT_SCOPED_MODELS, tenantDb } from "@/server/tenant-db";
import { createOrgUnit, createTenantWithUser } from "../../tests/helpers/factories";

/**
 * Aislamiento por cliente (spec 1.3, sección 7). Escenario: clientes A y B, cada
 * uno con unidades, un rol y un usuario. Todo se ejecuta "como A".
 */
describe("tenantDb — aislamiento entre clientes", () => {
  let a: Awaited<ReturnType<typeof createTenantWithUser>>;
  let b: Awaited<ReturnType<typeof createTenantWithUser>>;
  let unitB2: { id: string };

  beforeEach(async () => {
    a = await createTenantWithUser("cliente-a");
    b = await createTenantWithUser("cliente-b");
    await createOrgUnit(a.tenant.id, { code: "A-2", parentId: a.unit.id });
    unitB2 = await createOrgUnit(b.tenant.id, { code: "B-2", parentId: b.unit.id });
  });

  const asA = () => tenantDb(a.ctx);

  it("findMany devuelve solo unidades de A", async () => {
    const units = await asA().orgUnit.findMany();
    expect(units).toHaveLength(2);
    expect(units.every((u) => u.tenantId === a.tenant.id)).toBe(true);
  });

  it("findMany ignora un tenantId de B puesto a mano en el where", async () => {
    const units = await asA().orgUnit.findMany({ where: { tenantId: b.tenant.id } });
    expect(units.every((u) => u.tenantId === a.tenant.id)).toBe(true);
  });

  it("findFirst y findUnique con el id de una unidad de B devuelven null", async () => {
    expect(await asA().orgUnit.findFirst({ where: { id: b.unit.id } })).toBeNull();
    expect(await asA().orgUnit.findUnique({ where: { id: b.unit.id } })).toBeNull();
    // Con clave compuesta de B tampoco.
    expect(
      await asA().orgUnit.findUnique({
        where: { tenantId_code: { tenantId: b.tenant.id, code: "GG" } },
      }),
    ).toBeNull();
  });

  it("findUniqueOrThrow de B responde NotFoundError (como si no existiera)", async () => {
    await expect(asA().orgUnit.findUniqueOrThrow({ where: { id: b.unit.id } })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("findUnique con el id de una unidad propia sí la devuelve", async () => {
    const unit = await asA().orgUnit.findUnique({ where: { id: a.unit.id } });
    expect(unit?.id).toBe(a.unit.id);
  });

  it("update del id de B lanza NotFoundError y no modifica nada", async () => {
    await expect(
      asA().orgUnit.update({ where: { id: b.unit.id }, data: { name: "Hackeada" } }),
    ).rejects.toBeInstanceOf(NotFoundError);
    const untouched = await prisma.orgUnit.findUniqueOrThrow({ where: { id: b.unit.id } });
    expect(untouched.name).not.toBe("Hackeada");
  });

  it("delete del id de B lanza NotFoundError y no borra nada", async () => {
    await expect(asA().orgUnit.delete({ where: { id: unitB2.id } })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(await prisma.orgUnit.findUnique({ where: { id: unitB2.id } })).not.toBeNull();
  });

  it("update no permite mover un registro propio a otro cliente", async () => {
    await expect(
      asA().orgUnit.update({ where: { id: a.unit.id }, data: { tenantId: b.tenant.id } }),
    ).rejects.toBeInstanceOf(TenantMismatchError);
  });

  it("updateMany sin filtro solo afecta a A", async () => {
    const result = await asA().orgUnit.updateMany({ data: { isActive: false } });
    expect(result.count).toBe(2);
    const bActive = await prisma.orgUnit.count({
      where: { tenantId: b.tenant.id, isActive: true },
    });
    expect(bActive).toBe(2);
  });

  it("deleteMany sin filtro solo afecta a A", async () => {
    // Settings: tabla sin dependientes, se puede borrar sin romper claves foráneas.
    await prisma.tenantSetting.createMany({
      data: [
        { tenantId: a.tenant.id, key: "x", value: 1 },
        { tenantId: b.tenant.id, key: "x", value: 1 },
      ],
    });
    const result = await asA().tenantSetting.deleteMany();
    expect(result.count).toBe(1);
    expect(await prisma.tenantSetting.count({ where: { tenantId: b.tenant.id } })).toBe(1);
  });

  it("create con tenantId de B lanza TenantMismatchError", async () => {
    await expect(
      asA().orgUnit.create({
        data: { tenantId: b.tenant.id, code: "X", name: "Intrusa", kind: "OTHER" },
      }),
    ).rejects.toBeInstanceOf(TenantMismatchError);
    expect(await prisma.orgUnit.count({ where: { code: "X" } })).toBe(0);
  });

  it("create fijando el cliente por relación (tenant.connect) lanza TenantMismatchError", async () => {
    await expect(
      asA().orgUnit.create({
        data: { tenant: { connect: { id: b.tenant.id } }, code: "X", name: "Intrusa", kind: "OTHER" },
      }),
    ).rejects.toBeInstanceOf(TenantMismatchError);
  });

  it("create sin tenantId se crea en A", async () => {
    // El tipo exige tenantId; en tiempo de ejecución la extensión lo completa.
    const data = { code: "NUEVA", name: "Nueva", kind: "OTHER" } as const;
    const created = await asA().orgUnit.create({
      data: data as typeof data & { tenantId: string },
    });
    expect(created.tenantId).toBe(a.tenant.id);
  });

  it("createMany con un elemento de B lanza TenantMismatchError y no crea ninguno", async () => {
    await expect(
      asA().tenantSetting.createMany({
        data: [
          { tenantId: a.tenant.id, key: "ok", value: 1 },
          { tenantId: b.tenant.id, key: "mal", value: 1 },
        ],
      }),
    ).rejects.toBeInstanceOf(TenantMismatchError);
    expect(await prisma.tenantSetting.count()).toBe(0);
  });

  it("upsert sobre la clave de B no modifica B (y crea en A)", async () => {
    await prisma.tenantSetting.create({
      data: { tenantId: b.tenant.id, key: "tema", value: "B" },
    });
    const result = await asA().tenantSetting.upsert({
      where: { tenantId_key: { tenantId: b.tenant.id, key: "tema" } },
      create: { tenantId: a.tenant.id, key: "tema", value: "A" },
      update: { value: "pisado" },
    });
    expect(result.tenantId).toBe(a.tenant.id);
    const bSetting = await prisma.tenantSetting.findFirstOrThrow({
      where: { tenantId: b.tenant.id, key: "tema" },
    });
    expect(bSetting.value).toBe("B");
  });

  it("count, aggregate y groupBy cuentan solo A", async () => {
    expect(await asA().orgUnit.count()).toBe(2);
    const agg = await asA().orgUnit.aggregate({ _count: { _all: true } });
    expect(agg._count._all).toBe(2);
    const groups = await asA().orgUnit.groupBy({ by: ["tenantId"], _count: { _all: true } });
    expect(groups).toEqual([{ tenantId: a.tenant.id, _count: { _all: 2 } }]);
  });

  it("las transacciones interactivas también filtran", async () => {
    const count = await asA().$transaction((tx) => tx.orgUnit.count());
    expect(count).toBe(2);
  });

  it("modelos sin tenantId y SQL crudo fallan (no pasan sin filtro)", async () => {
    await expect(asA().tenant.findMany()).rejects.toThrow(/no tiene tenantId/);
    await expect(asA().user.findMany()).rejects.toThrow(/no tiene tenantId/);
    await expect(asA().$queryRaw`SELECT 1`).rejects.toThrow(/SQL crudo/);
  });

  it("tenantDb sin tenantId falla", () => {
    expect(() => tenantDb({ tenantId: "" })).toThrow();
  });
});

describe("tenantDb — cobertura de modelos", () => {
  it("todo modelo del esquema con campo tenantId está en TENANT_SCOPED_MODELS", () => {
    const schema = readFileSync(new URL("../../prisma/schema.prisma", import.meta.url), "utf8");
    const modelsWithTenantId = [...schema.matchAll(/^model\s+(\w+)\s*\{([\s\S]*?)^\}/gm)]
      .filter(([, , body]) => /^\s*tenantId\s/m.test(body))
      .map(([, name]) => name)
      .sort();

    expect(modelsWithTenantId.length).toBeGreaterThan(0);
    expect([...TENANT_SCOPED_MODELS].sort()).toEqual(modelsWithTenantId);
  });
});
