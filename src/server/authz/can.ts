import type { Ctx } from "@/server/context";
import { ForbiddenError } from "@/server/errors";

import { conditionHolds, type AuthzResource } from "./conditions";
import type { Permission } from "./permissions";

export type { AuthzResource } from "./conditions";

/**
 * Lo mínimo del contexto que necesita la autorización. `can()` acepta el `Ctx`
 * completo, pero pedir solo esto la hace fácil de probar sin base de datos.
 */
export type AuthzSubject = Pick<Ctx, "userId"> & {
  membership: Pick<Ctx["membership"], "scope" | "orgUnitIds" | "permissions">;
};

/**
 * Permisos que no dependen de una unidad (spec 1.4, sección 3): administran o
 * auditan el cliente completo. Es una regla de PRODUCTO, igual para todos.
 */
const UNIT_INDEPENDENT_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  "admin.users",
  "admin.config",
  "audit.read",
]);

/**
 * Permisos sujetos a segregación de funciones: quien envió el recurso a revisión
 * no puede aprobarlo él mismo (regla de producto, docs/05-roles-y-permisos.md).
 */
const SEGREGATED_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  "commitment.validate",
]);

/**
 * ¿Puede el usuario hacer `permission` sobre `resource`? (spec 1.4, regla 1)
 *
 * Función PURA: no consulta la base de datos. Combina tres capas y las reglas de
 * producto, y niega en cuanto una falla:
 *
 * 1. Permiso: el rol lo tiene.
 * 2. Alcance: con `OWN_UNIT`, si el recurso trae `orgUnitId`, debe estar en su
 *    unidad o dependientes. Si no trae unidad (p. ej. "¿puede crear un tema?")
 *    el alcance no decide (regla 5).
 * 3. Condición: la relación exigida (responsable, proponente, validador) se
 *    cumple. Si falta el dato → no (regla 4).
 * 4. Segregación de funciones: quien envió a cierre no valida. Si no se sabe
 *    quién lo envió → no (negar por defecto).
 *
 * El aislamiento por cliente NO se decide aquí: lo garantiza tenantDb(ctx).
 */
export function can(ctx: AuthzSubject, permission: Permission, resource?: AuthzResource): boolean {
  const { userId, membership } = ctx;
  if (!userId) return false;

  // 1. Permiso
  const condition = membership.permissions.get(permission);
  if (condition === undefined) return false;

  // 2. Alcance
  if (!UNIT_INDEPENDENT_PERMISSIONS.has(permission)) {
    if (membership.scope === "OWN_UNIT") {
      if (resource?.orgUnitId !== undefined && !membership.orgUnitIds.includes(resource.orgUnitId)) {
        return false;
      }
    } else if (membership.scope !== "ALL_UNITS") {
      // Alcance desconocido → negar.
      return false;
    }
  }

  // 3. Condición
  if (!conditionHolds(condition, userId, resource)) return false;

  // 4. Segregación de funciones
  if (SEGREGATED_PERMISSIONS.has(permission)) {
    const submittedBy = resource?.submittedForReviewById;
    if (!submittedBy || submittedBy === userId) return false;
  }

  return true;
}

/**
 * Como `can()`, pero lanza `ForbiddenError` si no puede (spec 1.4, regla 2).
 * Todo servicio de negocio empieza con esta llamada (regla 2 de CLAUDE.md).
 */
export function assertCan(ctx: AuthzSubject, permission: Permission, resource?: AuthzResource): void {
  if (!can(ctx, permission, resource)) throw new ForbiddenError();
}

/**
 * Filtro de alcance para listados (spec 1.4, regla 6), para combinar en el
 * `where` de una consulta de tenantDb:
 * - `OWN_UNIT` → solo registros de su unidad y dependientes.
 * - `ALL_UNITS` → sin filtro de unidad.
 * El filtro por cliente ya lo añade tenantDb.
 */
export function scopeWhere(
  ctx: Pick<AuthzSubject, "membership">,
): { orgUnitId: { in: string[] } } | Record<string, never> {
  if (ctx.membership.scope === "ALL_UNITS") return {};
  // OWN_UNIT, o cualquier valor inesperado: lo más restrictivo.
  return { orgUnitId: { in: [...ctx.membership.orgUnitIds] } };
}
