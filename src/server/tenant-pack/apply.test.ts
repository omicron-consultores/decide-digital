import { describe, expect, it } from "vitest";

import { prisma } from "@/server/db";

import { applyTenantPack } from "./apply";
import { defineTenantPack, type PermissionGrant, type TenantPack } from "./types";

/**
 * applyTenantPack y las condiciones de permiso (spec 1.4, sección 7).
 * Paquete ficticio y genérico: el producto no depende de ningún cliente real.
 */

function pack(grants: readonly PermissionGrant[]): TenantPack {
  return defineTenantPack({
    tenant: {
      slug: "cliente-pack",
      name: "Cliente Pack",
      legalName: "Cliente Pack S.A.",
      timezone: "America/La_Paz",
      topicCodePrefix: "PCK",
    },
    orgUnits: [{ code: "U1", name: "Unidad 1", kind: "GENERAL_MANAGEMENT" }],
    roles: [{ key: "rol-a", name: "Rol A", scope: "OWN_UNIT", permissions: grants }],
    settings: {
      "topics.requireMinimumDocuments": true,
      "topics.allowUrgencyException": true,
      "alerts.offsetsDays": [3, 1, 0],
      "alerts.dueSoonThresholdDays": 3,
      "commitments.closureValidator": "SUPERIOR_OF_RESPONSIBLE",
      "keyResults.enabled": true,
      "keyResults.maxPerUnitPerCycle": 3,
      "terminology.topic.singular": "Tema",
      "terminology.topic.plural": "Temas",
      "terminology.commitment.singular": "Compromiso",
      "terminology.commitment.plural": "Compromisos",
      "terminology.decision.singular": "Decisión",
      "terminology.decision.plural": "Decisiones",
      "branding.displayName": "Pack",
    },
  });
}

async function storedPermissions() {
  const rows = await prisma.rolePermission.findMany({
    where: { role: { key: "rol-a", tenant: { slug: "cliente-pack" } } },
    select: { permission: true, condition: true },
    orderBy: { permission: "asc" },
  });
  return rows.map((r) => [r.permission, r.condition]);
}

describe("applyTenantPack — condiciones de permiso", () => {
  const grants: PermissionGrant[] = [
    "topic.read",
    { permission: "commitment.update", condition: "IS_RESPONSIBLE" },
    { permission: "commitment.validate", condition: "IS_VALIDATOR" },
  ];

  it("guarda la condición (texto = NONE, objeto = su condición)", async () => {
    await applyTenantPack(prisma, pack(grants));

    expect(await storedPermissions()).toEqual([
      ["commitment.update", "IS_RESPONSIBLE"],
      ["commitment.validate", "IS_VALIDATOR"],
      ["topic.read", "NONE"],
    ]);
  });

  it("ejecutarlo dos veces no duplica ni pierde condiciones", async () => {
    await applyTenantPack(prisma, pack(grants));
    const first = await storedPermissions();
    await applyTenantPack(prisma, pack(grants));

    expect(await storedPermissions()).toEqual(first);
    expect(await prisma.rolePermission.count()).toBe(3);
  });

  it("si el paquete cambia la condición, se actualiza; lo que sobra se quita", async () => {
    await applyTenantPack(prisma, pack(grants));
    await applyTenantPack(
      prisma,
      pack([
        { permission: "topic.read", condition: "IS_PROPOSER" },
        "commitment.update",
      ]),
    );

    expect(await storedPermissions()).toEqual([
      ["commitment.update", "NONE"],
      ["topic.read", "IS_PROPOSER"],
    ]);
  });

  it("un permiso repetido en el paquete es un error y no deja cambios a medias", async () => {
    await expect(
      applyTenantPack(
        prisma,
        pack(["topic.read", { permission: "topic.read", condition: "IS_PROPOSER" }]),
      ),
    ).rejects.toThrow(/repite el permiso "topic.read"/);
    expect(await prisma.tenant.count()).toBe(0);
  });
});

describe("applyTenantPack — auditoría (spec 1.5, regla 7)", () => {
  it("registra config.tenant_pack_applied con actor sistema y un resumen", async () => {
    await applyTenantPack(prisma, pack(["topic.read", "audit.read"]));

    const tenant = await prisma.tenant.findUniqueOrThrow({ where: { slug: "cliente-pack" } });
    const events = await prisma.auditEvent.findMany();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      tenantId: tenant.id,
      actorId: null,
      action: "config.tenant_pack_applied",
      entityType: "Tenant",
      entityId: tenant.id,
      after: {
        slug: "cliente-pack",
        orgUnits: ["U1"],
        roles: [{ key: "rol-a", permissions: 2 }],
        permissions: 2,
      },
    });
    expect((events[0]!.after as { settings: string[] }).settings).toContain("keyResults.enabled");
  });

  it("si el paquete falla, no queda evento", async () => {
    await expect(
      applyTenantPack(prisma, pack(["topic.read", "topic.read"])),
    ).rejects.toThrow();
    expect(await prisma.auditEvent.count()).toBe(0);
  });
});
