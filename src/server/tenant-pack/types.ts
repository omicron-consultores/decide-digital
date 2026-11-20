import type { PermissionCondition } from "../authz/conditions";
import type { Permission } from "../authz/permissions";

/**
 * Paquete de cliente ("tenant pack", docs/07-variabilidad.md).
 *
 * El PRODUCTO define la forma; cada implementación la llena en
 * `tenants/<slug>/tenant.ts`. `src/` nunca importa de `tenants/` (D-014):
 * la dependencia va solo en sentido tenants → src.
 */

export type OrgUnitKind = "GENERAL_MANAGEMENT" | "MANAGEMENT" | "SUPPORT_UNIT" | "OTHER";
export type RoleScope = "OWN_UNIT" | "ALL_UNITS";

export type ClosureValidator = "SUPERIOR_OF_RESPONSIBLE" | "SECRETARIAT" | "DECISION_BODY";

/** Parámetros v0 (`TenantSetting`), con su tipo. Ver tabla en 07-variabilidad.md. */
export interface TenantSettingsValues {
  "topics.requireMinimumDocuments": boolean;
  "topics.allowUrgencyException": boolean;
  /** Días antes del vencimiento en que se alerta (0 = mismo día). La alerta de vencido es aparte. */
  "alerts.offsetsDays": number[];
  "alerts.dueSoonThresholdDays": number;
  "commitments.closureValidator": ClosureValidator;
  "keyResults.enabled": boolean;
  "keyResults.maxPerUnitPerCycle": number;
  "terminology.topic.singular": string;
  "terminology.topic.plural": string;
  "terminology.commitment.singular": string;
  "terminology.commitment.plural": string;
  "terminology.decision.singular": string;
  "terminology.decision.plural": string;
  "branding.displayName": string;
}

export type TenantSettingKey = keyof TenantSettingsValues;

export interface OrgUnitDefinition {
  /** Código único dentro del cliente, ej. "GG". */
  code: string;
  name: string;
  kind: OrgUnitKind;
  /** Código de la unidad padre; ausente = raíz. Debe aparecer antes en la lista. */
  parentCode?: string;
}

/**
 * Permiso concedido a un rol (spec 1.4, sección 5):
 * - texto, ej. `"topic.read"` → sin condición;
 * - objeto, ej. `{ permission: "commitment.update", condition: "IS_RESPONSIBLE" }`.
 */
export type PermissionGrant =
  | Permission
  | { permission: Permission; condition: PermissionCondition };

/** Forma normalizada de un `PermissionGrant` (texto → condición `NONE`). */
export function normalizeGrant(grant: PermissionGrant): {
  permission: Permission;
  condition: PermissionCondition;
} {
  return typeof grant === "string" ? { permission: grant, condition: "NONE" } : grant;
}

export interface RoleDefinition {
  /** Clave estable, ej. "GENERAL_MANAGER". */
  key: string;
  name: string;
  scope: RoleScope;
  /** Permisos concedidos; los ◐ de la matriz llevan su condición (la evalúa can()). */
  permissions: readonly PermissionGrant[];
}

export interface TenantPack {
  tenant: {
    slug: string;
    name: string;
    legalName: string;
    /** Zona horaria IANA, ej. "America/La_Paz". */
    timezone: string;
    /** Prefijo de códigos de temas, ej. "AND" → AND-2026-0001. */
    topicCodePrefix: string;
  };
  orgUnits: readonly OrgUnitDefinition[];
  /** Roles plantilla: se crean con isSystem = true. */
  roles: readonly RoleDefinition[];
  settings: TenantSettingsValues;
}

/** Ayuda de tipado para escribir paquetes de cliente. */
export function defineTenantPack(pack: TenantPack): TenantPack {
  return pack;
}
