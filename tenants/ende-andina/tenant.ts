/**
 * Paquete de cliente: ENDE ANDINA S.A.M.
 *
 * Estado: HIPÓTESIS. Lo marcado [H] se confirma o corrige en el levantamiento
 * (ver tenants/ende-andina/README.md). Lo marcado [TDR] viene del borrador de TDR.
 * Aquí solo va estructura y parámetros: nada de usuarios, correos ni secretos.
 */
import { defineTenantPack } from "../../src/server/tenant-pack/types";

export default defineTenantPack({
  tenant: {
    slug: "ende-andina",
    name: "ENDE Andina",
    legalName: "ENDE ANDINA S.A.M.",
    timezone: "America/La_Paz",
    topicCodePrefix: "AND", // [H]
  },

  // [H] Organigrama por confirmar: la web publicada muestra 3 gerencias
  // ("Gerencia Comercial y de Proyectos"); el TDR consideró 4.
  orgUnits: [
    { code: "GG", name: "Gerencia General", kind: "GENERAL_MANAGEMENT" },
    { code: "GAF", name: "Gerencia Administrativa Financiera", kind: "MANAGEMENT", parentCode: "GG" },
    { code: "GOM", name: "Gerencia de Operación y Mantenimiento", kind: "MANAGEMENT", parentCode: "GG" },
    { code: "GPP", name: "Gerencia de Planificación y Proyectos", kind: "MANAGEMENT", parentCode: "GG" },
    { code: "GCO", name: "Gerencia Comercial", kind: "MANAGEMENT", parentCode: "GG" },
    { code: "AL", name: "Asesoría Legal", kind: "SUPPORT_UNIT", parentCode: "GG" },
  ],

  // [H] Matriz v0 de docs/05-roles-y-permisos.md (spec 1.4, sección 5).
  // - ◐ "su unidad" / "alcance": lo cubre el alcance OWN_UNIT del rol.
  // - ◐ "si es responsable / proponente / validador": objeto con `condition`.
  // - ◐ "con justificación": regla de validación del módulo de temas, no de permisos.
  roles: [
    {
      key: "GENERAL_MANAGER",
      name: "Gerencia General",
      scope: "ALL_UNITS",
      permissions: [
        "topic.read",
        "topic.create",
        "topic.submit",
        "topic.return",
        "topic.withdraw",
        "topic.urgency_exception",
        "document.upload",
        "document.read",
        "meeting.manage",
        "decision.record",
        "decision.cancel",
        { permission: "commitment.update", condition: "IS_RESPONSIBLE" },
        "commitment.reschedule",
        { permission: "commitment.submit_review", condition: "IS_RESPONSIBLE" },
        { permission: "commitment.validate", condition: "IS_VALIDATOR" },
        "commitment.cancel",
        "keyresult.manage",
        "dashboard.view",
        "report.export",
        "audit.read",
      ],
    },
    {
      // Rol obligatorio [TDR].
      key: "SECRETARIAT",
      name: "Secretaría de Gerencia General",
      scope: "ALL_UNITS",
      permissions: [
        "topic.read",
        "topic.create",
        "topic.submit",
        "topic.return",
        "document.upload",
        "document.read",
        "meeting.manage",
        "decision.record",
        "commitment.update",
        "commitment.reschedule",
        { permission: "commitment.validate", condition: "IS_VALIDATOR" },
        "commitment.cancel",
        "keyresult.manage",
        "dashboard.view",
        "report.export",
        "audit.read",
      ],
    },
    {
      key: "AREA_MANAGER",
      name: "Gerente de área",
      scope: "OWN_UNIT",
      permissions: [
        "topic.read", // ◐ su unidad + temas en agenda donde participa
        "topic.create",
        "topic.submit",
        { permission: "topic.withdraw", condition: "IS_PROPOSER" },
        "topic.urgency_exception", // ◐ con justificación
        "document.upload",
        "document.read", // ◐ alcance
        { permission: "commitment.update", condition: "IS_RESPONSIBLE" },
        { permission: "commitment.reschedule", condition: "IS_RESPONSIBLE" },
        { permission: "commitment.submit_review", condition: "IS_RESPONSIBLE" },
        { permission: "commitment.validate", condition: "IS_VALIDATOR" },
        "keyresult.manage", // ◐ su unidad
        "dashboard.view", // ◐ su unidad
        "report.export", // ◐ su unidad
      ],
    },
    {
      key: "SUPPORT_USER",
      name: "Usuario de apoyo",
      scope: "OWN_UNIT",
      permissions: [
        "topic.read", // ◐ su unidad
        "topic.create",
        "document.upload",
        "document.read", // ◐ alcance
      ],
    },
    {
      key: "FUNCTIONAL_ADMIN",
      name: "Administrador funcional",
      scope: "ALL_UNITS",
      permissions: ["admin.users", "admin.config", "audit.read"],
    },
  ],

  // [H] Parámetros de docs/07-variabilidad.md.
  settings: {
    "topics.requireMinimumDocuments": true,
    "topics.allowUrgencyException": true, // [TDR]
    "alerts.offsetsDays": [3, 1, 0], // [TDR] + alerta de vencido
    "alerts.dueSoonThresholdDays": 3,
    "commitments.closureValidator": "SUPERIOR_OF_RESPONSIBLE",
    "keyResults.enabled": true, // [TDR]
    "keyResults.maxPerUnitPerCycle": 3, // [TDR]
    "terminology.topic.singular": "Tema",
    "terminology.topic.plural": "Temas",
    "terminology.commitment.singular": "Compromiso",
    "terminology.commitment.plural": "Compromisos",
    "terminology.decision.singular": "Decisión",
    "terminology.decision.plural": "Decisiones",
    "branding.displayName": "ENDE Decide Digital",
  },
});
