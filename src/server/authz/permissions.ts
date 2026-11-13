/**
 * Catálogo de permisos de Decide Digital (docs/05-roles-y-permisos.md, D-006).
 *
 * El catálogo vive en código (cambia con el código, versionado); la asignación de
 * permisos a roles es configuración por cliente (tabla `role_permissions`).
 * Las condiciones (◐ en la matriz: "si es responsable", "su unidad"...) NO están
 * aquí: las evalúa `can()` / `assertCan()` (punto 1.4).
 */
export const PERMISSIONS = {
  "topic.read": "Ver temas y expedientes (según alcance)",
  "topic.create": "Crear un tema en borrador",
  "topic.submit": "Presentar un tema (o volver a presentarlo)",
  "topic.return": "Observar / devolver un tema",
  "topic.withdraw": "Retirar un tema propio",
  "topic.urgency_exception": "Presentar sin respaldos mínimos, con justificación",
  "document.upload": "Subir respaldos o evidencias",
  "document.read": "Descargar documentos (según alcance y confidencialidad)",
  "meeting.manage": "Crear, convocar, cancelar reuniones; gestionar agenda y acta",
  "decision.record": "Registrar decisiones (y resoluciones del Directorio)",
  "decision.cancel": "Anular una decisión con motivo",
  "commitment.update": "Registrar avance, comentario, causa de incumplimiento (si es responsable)",
  "commitment.reschedule": "Reprogramar con justificación",
  "commitment.submit_review": "Enviar evidencia para cierre (si es responsable)",
  "commitment.validate": "Aceptar u observar el cierre (si es el validador designado)",
  "commitment.cancel": "Anular un compromiso",
  "keyresult.manage": "Gestionar resultados clave de su unidad",
  "dashboard.view": "Ver el tablero (según alcance)",
  "report.export": "Exportar reportes",
  "admin.users": "Gestionar usuarios y membresías",
  "admin.config": "Gestionar unidades, instancias, catálogos, parámetros y terminología",
  "audit.read": "Consultar la bitácora",
} as const satisfies Record<string, string>;

/** Clave de permiso válida, ej. `"topic.submit"`. */
export type Permission = keyof typeof PERMISSIONS;

/** Lista de todas las claves del catálogo. */
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export function isPermission(value: string): value is Permission {
  return Object.hasOwn(PERMISSIONS, value);
}
