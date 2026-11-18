import "server-only";

import { prisma } from "@/server/db";

export interface ActiveMembership {
  id: string;
  positionTitle: string;
  tenant: { id: string; slug: string; name: string };
  orgUnit: { id: string; code: string; name: string };
  role: { id: string; key: string; name: string };
}

/**
 * Membresía activa de un usuario: activa, vigente hoy y en un cliente activo.
 *
 * Usa el cliente Prisma base a propósito: se ejecuta ANTES de que exista un
 * contexto de cliente (es justamente lo que decide a qué cliente pertenece el
 * usuario), así que no puede pasar por tenantDb(). Solo lee las membresías del
 * propio usuario autenticado.
 *
 * TODO(1.3): si un usuario pertenece a varios clientes, permitir elegir el cliente
 * activo. Por ahora se toma la membresía más antigua.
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
      tenant: { select: { id: true, slug: true, name: true } },
      orgUnit: { select: { id: true, code: true, name: true } },
      role: { select: { id: true, key: true, name: true } },
    },
  });
}
