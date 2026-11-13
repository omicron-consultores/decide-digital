# 04 — Modelo de datos v0

> Estado: **v0, borrador de trabajo.** Se ajusta con el levantamiento de ENDE Andina. Los nombres en código van en inglés (ver `02-glosario.md`).

## Reglas generales (obligatorias)

1. **Toda tabla de negocio tiene `tenantId`** y un índice que lo incluye. Excepciones: las tablas de identidad de Better Auth (`user`, `session`, `account`, `verification`, `twoFactor`) y `Tenant`.
2. **IDs**: UUID generados por la base de datos o por Prisma. Nunca enteros autoincrementales expuestos en URLs.
3. **Fechas** en UTC (`timestamptz`). Se muestran en la zona horaria del cliente (`Tenant.timezone`).
4. **Sin borrado físico de registros de negocio.** Se anulan con `cancelledAt`, `cancelledById` y `cancelReason`.
5. **Columnas comunes**: `createdAt`, `updatedAt`, `createdById` en las entidades principales.
6. **Los archivos no van en la base de datos**: la tabla `Document` guarda metadatos y una `storageKey`; el archivo vive en el almacenamiento S3-compatible.
7. **Estados como `enum`** de Prisma, alineados con `03-ciclo-de-estados.md`.

## Diagrama de relaciones

```mermaid
erDiagram
    Tenant ||--o{ OrgUnit : tiene
    Tenant ||--o{ Membership : tiene
    Tenant ||--o{ Role : define
    Tenant ||--o{ DecisionBody : define
    Tenant ||--o{ DocumentType : define
    Tenant ||--o{ TenantSetting : configura
    User ||--o{ Membership : pertenece
    OrgUnit ||--o{ OrgUnit : contiene
    Membership }o--|| OrgUnit : "en unidad"
    Membership }o--|| Role : "con rol"
    Role ||--o{ RolePermission : otorga
    DecisionBody ||--o{ Meeting : celebra
    DecisionBody }o--o| DecisionBody : "eleva a"
    OrgUnit ||--o{ Topic : propone
    Topic ||--o{ Document : "respaldos"
    Topic ||--o{ AgendaItem : "aparece en"
    Meeting ||--o{ AgendaItem : contiene
    Meeting ||--o{ MeetingParticipant : convoca
    Topic ||--o{ Decision : recibe
    Decision }o--o| Meeting : "tomada en"
    Decision }o--|| DecisionBody : "tomada por"
    Decision ||--o{ Commitment : genera
    Commitment ||--o{ CommitmentUpdate : seguimiento
    Commitment ||--o{ Document : evidencias
    Commitment }o--o| KeyResult : contribuye
    Cycle ||--o{ KeyResult : agrupa
    OrgUnit ||--o{ KeyResult : prioriza
    User ||--o{ Notification : recibe
    Tenant ||--o{ AuditEvent : registra
```

## Entidades

### Organización y acceso

**Tenant** — cliente.
`id`, `slug` (único, ej. `ende-andina`), `name`, `legalName`, `timezone` (ej. `America/La_Paz`), `topicCodePrefix` (ej. `AND`), `isActive`, `createdAt`.

**TenantSetting** — parámetros y terminología.
`id`, `tenantId`, `key` (ej. `alerts.offsetsDays`, `keyResults.maxPerUnitPerCycle`, `commitments.closureValidator`, `terminology.commitment.singular`), `value` (JSON), `updatedAt`, `updatedById`. Único: (`tenantId`, `key`).

**OrgUnit** — unidad organizacional (árbol).
`id`, `tenantId`, `parentId?`, `code` (ej. `GG`, `GAF`), `name`, `kind` (`GENERAL_MANAGEMENT` | `MANAGEMENT` | `SUPPORT_UNIT` | `OTHER`), `isActive`.

**User** — creado y gestionado por **Better Auth** (tabla `user`). Agregamos solo lo imprescindible: `name`, `email`. Los datos de cargo van en `Membership`.

**Membership** — pertenencia de un usuario a un cliente.
`id`, `tenantId`, `userId`, `orgUnitId`, `roleId`, `positionTitle` (cargo, ej. "Gerente Administrativo Financiero"), `isActive`, `startsAt`, `endsAt?`. Único: (`tenantId`, `userId`) en v0 (un rol por cliente).

**Role** — rol definido por cliente.
`id`, `tenantId`, `key` (ej. `GENERAL_MANAGER`, `SECRETARIAT`), `name`, `scope` (`OWN_UNIT` | `ALL_UNITS`), `isSystem` (los roles plantilla no se borran).

**RolePermission** — acciones permitidas al rol.
`roleId`, `permission` (texto del catálogo en código, ej. `topic.submit`). Clave: (`roleId`, `permission`).

### Instancias y reuniones

**DecisionBody** — instancia decisora.
`id`, `tenantId`, `name` (ej. "Gerencia General", "Reunión Gerencial", "Directorio"), `kind` (`INDIVIDUAL` | `COLLEGIATE`), `orgUnitId?`, `escalatesToId?` (instancia superior), `hasSystemUsers` (false para el Directorio de ENDE Andina), `isActive`.

**Meeting** — reunión de una instancia colegiada.
`id`, `tenantId`, `decisionBodyId`, `code` (ej. `RG-2026-012`), `title`, `scheduledAt`, `modality` (`IN_PERSON` | `VIRTUAL` | `HYBRID`), `location?`, `status`, `convenedAt?`, `heldAt?`, `minutesDocumentId?`, `cancelledAt?`, `cancelReason?`.

**MeetingParticipant** — `meetingId`, `userId?`, `externalName?`, `role` (`CHAIR` | `SECRETARY` | `MEMBER` | `GUEST`), `attended?`.

**AgendaItem** — `id`, `meetingId`, `topicId`, `order`, `addedAfterConvened` (bool), `changeReason?`.

### El expediente

**Topic** — tema / expediente.
`id`, `tenantId`, `code` (único por cliente, ej. `AND-2026-0001`), `title`, `description`, `proposingUnitId`, `proposedById`, `targetBodyId` (instancia que debe decidir), `priority` (`LOW` | `MEDIUM` | `HIGH` | `CRITICAL`), `confidentiality` (`NORMAL` | `RESTRICTED`), `status`, `submittedAt?`, `urgencyException` (bool), `urgencyJustification?`, `returnReason?`, `withdrawnReason?`, `createdAt`, `updatedAt`.

**TenantCounter** — secuencias por cliente para códigos.
`tenantId`, `key` (ej. `topic:2026`), `value`. Se incrementa dentro de la transacción que crea el tema.

**DocumentType** — catálogo de tipos de documento.
`id`, `tenantId`, `name` (ej. "Informe técnico", "Informe legal"), `appliesTo` (`SUPPORT` | `EVIDENCE` | `MINUTES` | `ANY`), `isMinimumRequired` (para presentar un tema), `isActive`.

**Document** — metadatos de un archivo.
`id`, `tenantId`, `kind` (`SUPPORT` | `EVIDENCE` | `MINUTES` | `RESOLUTION`), `documentTypeId?`, `topicId?`, `commitmentId?`, `meetingId?`, `fileName`, `mimeType`, `sizeBytes`, `sha256`, `storageKey`, `version` (entero), `supersedesId?` (versión anterior), `uploadedById`, `uploadedAt`, `cancelledAt?`, `cancelReason?`.
> Exactamente uno de `topicId` / `commitmentId` / `meetingId` debe estar presente (validado en el servicio y con un `CHECK` en la migración).

### Decisión y cumplimiento

**Decision** — **inmutable** una vez registrada.
`id`, `tenantId`, `topicId`, `decisionBodyId`, `meetingId?`, `type` (`APPROVE` | `REJECT` | `INSTRUCT` | `POSTPONE` | `ELEVATE`), `text` (lo decidido), `rationale?`, `decidedAt`, `recordedById`, `resolutionDocumentId?`, `cancelledAt?`, `cancelledById?`, `cancelReason?`.

**Commitment** — compromiso / acuerdo.
`id`, `tenantId`, `decisionId`, `topicId` (denormalizado para consultas), `code` (ej. `AND-2026-0001-C1`), `description`, `responsibleUserId`, `responsibleUnitId`, `dueDate` (vigente), `originalDueDate`, `indicator?`, `expectedResult?`, `expectedEvidence?`, `keyResultId?`, `status`, `progressPercent` (0–100), `submittedForReviewAt?`, `closedAt?`, `closedById?`, `cancelledAt?`, `cancelReason?`.

**CommitmentUpdate** — seguimiento (solo inserción).
`id`, `tenantId`, `commitmentId`, `type` (`PROGRESS` | `COMMENT` | `RESCHEDULE` | `NON_COMPLIANCE_CAUSE` | `REVIEW_SUBMITTED` | `REVIEW_REJECTED` | `REVIEW_ACCEPTED`), `progressPercent?`, `comment?`, `previousDueDate?`, `newDueDate?`, `authorId`, `createdAt`.

**Cycle** — `id`, `tenantId`, `name` (ej. "Noviembre 2026"), `startsAt`, `endsAt`, `isActive`.

**KeyResult** — resultado clave.
`id`, `tenantId`, `cycleId`, `orgUnitId`, `title`, `indicator`, `target`, `ownerId`, `dueDate`, `expectedEvidence?`, `status`.

### Comunicación y auditoría

**Notification** — `id`, `tenantId`, `userId`, `type` (`ALERT_DUE_SOON` | `ALERT_DUE_TODAY` | `ALERT_OVERDUE` | `COMMITMENT_ASSIGNED` | `TOPIC_RETURNED` | `MEETING_CONVENED` | `REVIEW_REQUESTED` | ...), `entityType`, `entityId`, `title`, `body`, `dedupKey` (único: evita duplicados), `readAt?`, `emailStatus` (`PENDING` | `SENT` | `FAILED` | `SKIPPED`), `createdAt`.

**AuditEvent** — **solo inserción, nunca se modifica.**
`id`, `tenantId`, `actorId?` (null = sistema), `action` (ej. `topic.submit`), `entityType`, `entityId`, `before` (JSON?), `after` (JSON?), `metadata` (JSON: ip, userAgent, requestId), `createdAt`.
> En producción, el usuario de base de datos de la app no tendrá permiso de `UPDATE`/`DELETE` sobre esta tabla.

## Lo que deliberadamente NO está en v0

- Permisos por registro individual (ACL). Solo rol + unidad + confidencialidad.
- Firma digital de actas.
- Multi-idioma.
- Historial versionado de todas las entidades (lo cubre `AuditEvent`).
- Tablas de la capa de IA.
