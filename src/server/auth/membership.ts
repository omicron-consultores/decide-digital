import "server-only";

import type { PermissionCondition, RoleScope } from "@/generated/prisma/client";
import { prisma } from "@/server/db";

export interface ActiveMembership {
  id: string;
  positionTitle: string;
  tenant: { id: string; slug: string; name: string; timezone: string };
  orgUnit: { id: string; code: string; name: string };
  role: {
    id: string;
    key: string;
    name: string;
    scope: RoleScope;
    permissions: { permission: string; condition: PermissionCondition }[];
  };
}

/**
 * Membresía activa de un usuario: activa, vigente hoy y en un cliente activo.
 *
 * Usa el cliente Prisma base a propósito: se ejecuta ANTES de que exista un
 * contexto de cliente (es justamente lo que decide a qué cliente pertenece el
 * usuario), así que no puede pasar por tenantDb(). Solo lee las membresías del
 * propio usuario autenticado.
 *
 * Es la fuente del contexto de petición (getContext(), src/server/context.ts):
 * el tenantId del contexto sale de aquí, nunca de la URL ni de un formulario.
 *
 * TODO(levantamiento): si un usuario pertenece a varios clientes, permitir elegir
 * el cliente activo. Por ahora se toma la membresía más antigua.
 */
export async function getActiveMembership(userId: string): Promise<ActiveMembership | null> {
  const now = new Date();
  return prisma.membership.findFirst({
    where: {
      userId,
      isActive: true,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
      tenant: { isActive: true },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      positionTitle: true,
      tenant: { select: { id: true, slug: true, name: true, timezone: true } },
      orgUnit: { select: { id: true, code: true, name: true } },
      role: {
        select: {
          id: true,
          key: true,
          name: true,
          scope: true,
          permissions: { select: { permission: true, condition: true } },
        },
      },
    },
  });
}
