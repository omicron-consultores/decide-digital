import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { recordAudit } from "../audit/record-audit";

import { normalizeGrant, type TenantPack } from "./types";

/**
 * Aplica un paquete de cliente a la base de datos de forma IDEMPOTENTE:
 * se puede ejecutar muchas veces sin duplicar registros.
 *
 * - Cliente, unidades, roles y parámetros: `upsert` por su clave natural
 *   (slug; tenantId+code; tenantId+key). Si ya existen, se actualizan con los
 *   valores del paquete (el paquete es la fuente de verdad al ejecutar el seed).
 * - Permisos de cada rol: se sincronizan con la lista del paquete (se añaden los
 *   que faltan, se quitan los que sobran y se actualiza la condición de los que
 *   ya existen). Es configuración, no dato de negocio.
 * - Lo que exista en la base y ya no esté en el paquete NO se borra ni se desactiva.
 *
 * - Al final registra `config.tenant_pack_applied` (actor = sistema) con un
 *   resumen de lo aplicado (spec 1.5, regla 7).
 *
 * Todo ocurre en una transacción: si algo falla, el cliente queda como estaba.
 * Usa el cliente Prisma base a propósito: es una tarea de sistema (seed), no una
 * acción de usuario, así que no pasa por tenantDb()/assertCan().
 */
export async function applyTenantPack(prisma: PrismaClient, pack: TenantPack): Promise<void> {
  await prisma.$transaction(applyPack(pack), PACK_TRANSACTION_OPTIONS);
}

/**
 * La transacción hace una consulta por unidad, rol, permiso y parámetro (decenas).
 * Contra una base remota (seed de staging desde la computadora de Kurt hacia
 * Supabase) cada consulta es un viaje de ~100–150 ms y se superan los 5 s que
 * Prisma permite por defecto (error P2028). Es una tarea de sistema poco
 * frecuente, así que se permite más tiempo en vez de partir la transacción.
 */
const PACK_TRANSACTION_OPTIONS = { maxWait: 10_000, timeout: 120_000 } as const;

function applyPack(pack: TenantPack) {
  return async (tx: Prisma.TransactionClient): Promise<void> => {
    const tenant = await tx.tenant.upsert({
      where: { slug: pack.tenant.slug },
      create: pack.tenant,
      update: pack.tenant,
    });
    const tenantId = tenant.id;

    // Unidades en orden: el padre debe existir antes que sus hijas.
    const unitIdByCode = new Map<string, string>();
    for (const unit of pack.orgUnits) {
      let parentId: string | null = null;
      if (unit.parentCode) {
        const found = unitIdByCode.get(unit.parentCode);
        if (!found) {
          throw new Error(
            `Paquete "${pack.tenant.slug}": la unidad "${unit.code}" referencia al padre "${unit.parentCode}", que no está definido antes.`,
          );
        }
        parentId = found;
      }
      const data = { name: unit.name, kind: unit.kind, parentId };
      const saved = await tx.orgUnit.upsert({
        where: { tenantId_code: { tenantId, code: unit.code } },
        create: { tenantId, code: unit.code, ...data },
        update: data,
      });
      unitIdByCode.set(unit.code, saved.id);
    }

    for (const role of pack.roles) {
      const data = { name: role.name, scope: role.scope, isSystem: true };
      const saved = await tx.role.upsert({
        where: { tenantId_key: { tenantId, key: role.key } },
        create: { tenantId, key: role.key, ...data },
        update: data,
      });

      // Un permiso repetido en el paquete es un error de configuración: fallar
      // en vez de elegir en silencio una de las dos condiciones.
      const grants = role.permissions.map(normalizeGrant);
      const permissions = grants.map((grant) => grant.permission);
      const duplicated = permissions.find((p, i) => permissions.indexOf(p) !== i);
      if (duplicated) {
        throw new Error(
          `Paquete "${pack.tenant.slug}": el rol "${role.key}" repite el permiso "${duplicated}".`,
        );
      }

      await tx.rolePermission.deleteMany({
        where: { roleId: saved.id, permission: { notIn: permissions } },
      });
      for (const { permission, condition } of grants) {
        await tx.rolePermission.upsert({
          where: { roleId_permission: { roleId: saved.id, permission } },
          create: { tenantId, roleId: saved.id, permission, condition },
          update: { condition },
        });
      }
    }

    for (const [key, value] of Object.entries(pack.settings)) {
      const json = value as Prisma.InputJsonValue;
      await tx.tenantSetting.upsert({
        where: { tenantId_key: { tenantId, key } },
        create: { tenantId, key, value: json },
        update: { value: json },
      });
    }

    await recordAudit(tx, {
      tenantId,
      actorId: null,
      action: "config.tenant_pack_applied",
      entityType: "Tenant",
      entityId: tenantId,
      after: {
        slug: pack.tenant.slug,
        orgUnits: pack.orgUnits.map((unit) => unit.code),
        roles: pack.roles.map((role) => ({
          key: role.key,
          permissions: role.permissions.length,
        })),
        permissions: pack.roles.reduce((total, role) => total + role.permissions.length, 0),
        settings: Object.keys(pack.settings),
      },
    });
  };
}
