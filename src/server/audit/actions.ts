/**
 * Catálogo de acciones de auditoría (spec 1.5, regla 2).
 *
 * Formato `<módulo>.<verbo>` en inglés. La descripción en español sirve para la
 * futura pantalla de bitácora. Cada módulo de F2 agrega aquí sus acciones al
 * nacer (`topic.submit`, `commitment.reschedule`…): así un texto mal escrito es
 * un error de compilación, no un evento imposible de filtrar.
 */
export const AUDIT_ACTIONS = {
  "auth.login_succeeded": "Ingreso exitoso",
  "auth.login_failed": "Intento de ingreso fallido",
  "auth.two_factor_enabled": "Activación del doble factor",
  "auth.logout": "Salida de la plataforma",
  "config.tenant_pack_applied": "Aplicación del paquete de configuración del cliente",
} as const satisfies Record<string, string>;

/** Acción de auditoría válida, ej. `"auth.login_succeeded"`. */
export type AuditAction = keyof typeof AUDIT_ACTIONS;

export function isAuditAction(value: string): value is AuditAction {
  return Object.hasOwn(AUDIT_ACTIONS, value);
}
