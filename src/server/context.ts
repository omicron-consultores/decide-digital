import "server-only";

import { randomUUID } from "node:crypto";

import { redirect } from "next/navigation";
import { cache } from "react";

import type { RoleScope } from "@/generated/prisma/client";
import { getActiveMembership } from "@/server/auth/membership";
import type { PermissionCondition } from "@/server/authz/conditions";
import { requireUser } from "@/server/auth/session";
import { NoMembershipError } from "@/server/errors";
import { tenantDb } from "@/server/tenant-db";

export const NO_ACCESS_PATH = "/sin-acceso";

/**
 * Contexto de petición (spec 1.3, sección 4): quién es el usuario, a qué cliente
 * pertenece, en qué unidad y con qué rol y permisos. Todo el código de negocio
 * lo recibe como primer parámetro.
 */
export type Ctx = {
  userId: string;
  tenantId: string;
  tenant: { slug: string; name: string; timezone: string };
  membership: {
    id: string;
    roleKey: string;
    scope: RoleScope;
    orgUnitId: string;
    /** Su unidad + todas las dependientes (para el alcance OWN_UNIT, punto 1.4). */
    orgUnitIds: string[];
    /**
     * Permisos del rol y la condición de cada uno (spec 1.4, regla 7).
     * No consultar directamente: usar can() / assertCan() (src/server/authz/can.ts).
     */
    permissions: ReadonlyMap<string, PermissionCondition>;
    // Datos de presentación (inicio, encabezados). No usar para decidir permisos.
    roleName: string;
    orgUnitName: string;
    positionTitle: string;
  };
  /** Identificador de la petición para correlacionar auditoría y logs. */
  requestId: string;
};

/**
 * Construye el contexto de un usuario YA autenticado.
 *
 * El `tenantId` sale SIEMPRE de la membresía activa en la base de datos (regla 2),
 * nunca de la URL, de un formulario ni de una cookie.
 *
 * @throws NoMembershipError si no tiene membresía activa y vigente en un cliente activo.
 */
export async function buildContext(userId: string): Promise<Ctx> {
  const membership = await getActiveMembership(userId);
  if (!membership) throw new NoMembershipError();

  const tenantId = membership.tenant.id;
  const units = await tenantDb({ tenantId }).orgUnit.findMany({
    select: { id: true, parentId: true },
  });

  return {
    userId,
    tenantId,
    tenant: {
      slug: membership.tenant.slug,
      name: membership.tenant.name,
      timezone: membership.tenant.timezone,
    },
    membership: {
      id: membership.id,
      roleKey: membership.role.key,
      scope: membership.role.scope,
      orgUnitId: membership.orgUnit.id,
      orgUnitIds: collectSubtree(membership.orgUnit.id, units),
      permissions: new Map(
        membership.role.permissions.map((p) => [p.permission, p.condition] as const),
      ),
      roleName: membership.role.name,
      orgUnitName: membership.orgUnit.name,
      positionTitle: membership.positionTitle,
    },
    requestId: randomUUID(),
  };
}

/**
 * Ids de la unidad `rootId` y de todas sus descendientes (recorrido en anchura).
 *
 * Incluye unidades inactivas: sus datos históricos siguen dentro del alcance de
 * quien dirige la unidad superior.
 * TODO(levantamiento): confirmar con el cliente que las unidades inactivas cuentan.
 *
 * Se calcula en memoria: un cliente tiene decenas de unidades, no miles. El
 * conjunto `seen` protege de un ciclo accidental en los datos.
 */
export function collectSubtree(
  rootId: string,
  units: ReadonlyArray<{ id: string; parentId: string | null }>,
): string[] {
  const childrenByParent = new Map<string, string[]>();
  for (const unit of units) {
    if (!unit.parentId) continue;
    const siblings = childrenByParent.get(unit.parentId) ?? [];
    siblings.push(unit.id);
    childrenByParent.set(unit.parentId, siblings);
  }

  const result: string[] = [];
  const seen = new Set<string>();
  const queue = [rootId];
  while (queue.length > 0) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    queue.push(...(childrenByParent.get(id) ?? []));
  }
  return result;
}

/**
 * Contexto de la petición actual (regla 1). Usar al inicio de toda página interna
 * y de toda Server Action de negocio.
 *
 * - Sin sesión válida o sin doble factor → redirige (requireUser, como en 1.2).
 * - Sin membresía activa → redirige a /sin-acceso.
 *
 * `cache` de React: si layout, página y componentes lo piden en la misma
 * petición, las consultas se hacen una sola vez.
 */
export const getContext = cache(async (): Promise<Ctx> => {
  const user = await requireUser();
  try {
    return await buildContext(user.id);
  } catch (error) {
    if (error instanceof NoMembershipError) redirect(NO_ACCESS_PATH);
    throw error;
  }
});
