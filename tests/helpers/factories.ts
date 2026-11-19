import { randomUUID } from "node:crypto";

import type { OrgUnitKind, PermissionCondition, RoleScope } from "@/generated/prisma/client";
import { buildContext, type Ctx } from "@/server/context";
import { prisma } from "@/server/db";

/**
 * Fábricas de datos para tests (spec 1.3, sección 6).
 *
 * Usan el cliente Prisma BASE a propósito: preparan datos de varios clientes,
 * que es justo lo que tenantDb impide. Todos los datos son ficticios y se
 * borran con TRUNCATE antes de cada test (tests/setup.ts).
 */

const unique = () => randomUUID().slice(0, 8);

export async function createTenant(overrides: { slug?: string; name?: string } = {}) {
  const slug = overrides.slug ?? `cliente-${unique()}`;
  return prisma.tenant.create({
    data: {
      slug,
      name: overrides.name ?? `Cliente ${slug}`,
      legalName: `Cliente ${slug} S.A.`,
      timezone: "America/La_Paz",
      topicCodePrefix: slug.slice(0, 3).toUpperCase(),
    },
  });
}

export async function createOrgUnit(
  tenantId: string,
  overrides: { code?: string; name?: string; parentId?: string | null; kind?: OrgUnitKind; isActive?: boolean } = {},
) {
  const code = overrides.code ?? `U-${unique()}`;
  return prisma.orgUnit.create({
    data: {
      tenantId,
      code,
      name: overrides.name ?? `Unidad ${code}`,
      kind: overrides.kind ?? "MANAGEMENT",
      parentId: overrides.parentId ?? null,
      isActive: overrides.isActive ?? true,
    },
  });
}

export async function createRole(
  tenantId: string,
  overrides: {
    key?: string;
    name?: string;
    scope?: RoleScope;
    /** Texto = sin condición; objeto = permiso con condición (spec 1.4). */
    permissions?: Array<string | { permission: string; condition: PermissionCondition }>;
  } = {},
) {
  const key = overrides.key ?? `rol-${unique()}`;
  const role = await prisma.role.create({
    data: {
      tenantId,
      key,
      name: overrides.name ?? `Rol ${key}`,
      scope: overrides.scope ?? "OWN_UNIT",
    },
  });
  const permissions = overrides.permissions ?? [];
  if (permissions.length > 0) {
    await prisma.rolePermission.createMany({
      data: permissions.map((grant) =>
        typeof grant === "string"
          ? { tenantId, roleId: role.id, permission: grant }
          : { tenantId, roleId: role.id, ...grant },
      ),
    });
  }
  return role;
}

/** Crea un usuario (fila de Better Auth, sin contraseña) sin membresía. */
export async function createUser(overrides: { name?: string; email?: string } = {}) {
  const id = unique();
  return prisma.user.create({
    data: {
      id: `user-${id}`,
      name: overrides.name ?? `Usuario ${id}`,
      email: overrides.email ?? `usuario-${id}@test.local`,
      emailVerified: true,
      twoFactorEnabled: true,
    },
  });
}

/** Crea un usuario con membresía en `tenantId`, en la unidad y rol indicados. */
export async function createUserWithMembership(input: {
  tenantId: string;
  orgUnitId: string;
  roleId: string;
  positionTitle?: string;
  isActive?: boolean;
  startsAt?: Date;
  endsAt?: Date | null;
}) {
  const user = await createUser();
  const membership = await prisma.membership.create({
    data: {
      tenantId: input.tenantId,
      userId: user.id,
      orgUnitId: input.orgUnitId,
      roleId: input.roleId,
      positionTitle: input.positionTitle ?? "Cargo de prueba",
      isActive: input.isActive ?? true,
      startsAt: input.startsAt ?? new Date(Date.now() - 60_000),
      endsAt: input.endsAt ?? null,
    },
  });
  return { user, membership };
}

/** Contexto real de un usuario, calculado igual que en producción (sin sesión HTTP). */
export function ctxFor(userId: string): Promise<Ctx> {
  return buildContext(userId);
}

/**
 * Escenario estándar: un cliente con una unidad, un rol y un usuario con membresía.
 * Devuelve también su contexto.
 */
export async function createTenantWithUser(slug: string) {
  const tenant = await createTenant({ slug });
  const unit = await createOrgUnit(tenant.id, { code: "GG", name: `Gerencia ${slug}` });
  const role = await createRole(tenant.id, { key: "gerente", permissions: ["topic.read"] });
  const { user } = await createUserWithMembership({
    tenantId: tenant.id,
    orgUnitId: unit.id,
    roleId: role.id,
  });
  const ctx = await ctxFor(user.id);
  return { tenant, unit, role, user, ctx };
}
