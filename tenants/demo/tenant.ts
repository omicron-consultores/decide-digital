/**
 * Paquete de cliente: organización de demostración (datos ficticios).
 *
 * Sirve para desarrollo, staging y para comprobar que el producto no depende de
 * ningún cliente real. Misma estructura de roles que la implementación ENDE Andina,
 * con unidades genéricas de una entidad pública.
 */
import { defineTenantPack } from "../../src/server/tenant-pack/types";

export default defineTenantPack({
  tenant: {
    slug: "demo",
    name: "Organización Demo",
    legalName: "Organización Demo (ficticia)",
    timezone: "America/La_Paz",
    topicCodePrefix: "DEM",
  },

  orgUnits: [
    { code: "DG", name: "Dirección General", kind: "GENERAL_MANAGEMENT" },
    { code: "DAF", name: "Dirección Administrativa Financiera", kind: "MANAGEMENT", parentCode: "DG" },
    { code: "DOP", name: "Dirección de Operaciones", kind: "MANAGEMENT", parentCode: "DG" },
    { code: "DPL", name: "Dirección de Planificación", kind: "MANAGEMENT", parentCode: "DG" },
    { code: "AJ", name: "Asesoría Jurídica", kind: "SUPPORT_UNIT", parentCode: "DG" },
  ],

  roles: [
    {
      key: "GENERAL_MANAGER",
      name: "Dirección General",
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
      key: "SECRETARIAT",
      name: "Secretaría de Dirección General",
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
      name: "Director de área",
      scope: "OWN_UNIT",
      permissions: [
        "topic.read",
        "topic.create",
        "topic.submit",
        { permission: "topic.withdraw", condition: "IS_PROPOSER" },
        "topic.urgency_exception",
        "document.upload",
        "document.read",
        { permission: "commitment.update", condition: "IS_RESPONSIBLE" },
        { permission: "commitment.reschedule", condition: "IS_RESPONSIBLE" },
        { permission: "commitment.submit_review", condition: "IS_RESPONSIBLE" },
        { permission: "commitment.validate", condition: "IS_VALIDATOR" },
        "keyresult.manage",
        "dashboard.view",
        "report.export",
      ],
    },
    {
      key: "SUPPORT_USER",
      name: "Usuario de apoyo",
      scope: "OWN_UNIT",
      permissions: ["topic.read", "topic.create", "document.upload", "document.read"],
    },
    {
      key: "FUNCTIONAL_ADMIN",
      name: "Administrador funcional",
      scope: "ALL_UNITS",
      permissions: ["admin.users", "admin.config", "audit.read"],
    },
  ],

  settings: {
    "topics.requireMinimumDocuments": true,
    "topics.allowUrgencyException": true,
    "alerts.offsetsDays": [3, 1, 0],
    "alerts.dueSoonThresholdDays": 3,
    "commitments.closureValidator": "SUPERIOR_OF_RESPONSIBLE",
    "keyResults.enabled": true,
    "keyResults.maxPerUnitPerCycle": 3,
    "terminology.topic.singular": "Tema",
    "terminology.topic.plural": "Temas",
    "terminology.commitment.singular": "Compromiso",
    "terminology.commitment.plural": "Compromisos",
    "terminology.decision.singular": "Decisión",
    "terminology.decision.plural": "Decisiones",
    "branding.displayName": "Decide Digital (demo)",
  },
});
