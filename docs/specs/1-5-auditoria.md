# Spec 1.5 — Auditoría de solo inserción

| Campo | Valor |
|---|---|
| Punto del índice | 1.5 (2%) |
| Estado | Implementada |
| Depende de | 1.3 (`ctx`, `tenantDb`), 1.4 |

## 1. Objetivo
Que cada cambio de negocio deje una huella **inalterable**: quién, qué, cuándo, sobre qué registro, cómo estaba antes y cómo quedó. Es la base de la trazabilidad (el valor central del producto) y de lo que exigirá un control posterior de la Contraloría. Este punto deja la **infraestructura** lista; cada módulo de F2 la usará.

## 2. Reglas
1. **Helper único para servicios:** `audit(tx, ctx, { action, entityType, entityId, before?, after? })`. Completa solo `tenantId`, `actorId` y `metadata.requestId` desde el contexto. Se llama **dentro de la misma transacción** que el cambio (si el cambio falla, no queda evento; si el evento falla, no queda el cambio).
2. **Nombres de acción** con el formato `<módulo>.<verbo>` en inglés: `topic.submit`, `commitment.reschedule`, `config.tenant_pack_applied`. Se describen como constante tipada (catálogo), no como textos sueltos.
3. **Solo inserción, en dos barreras:**
   - en la aplicación: `tenantDb` rechaza `update`, `updateMany`, `delete`, `deleteMany` y `upsert` sobre `AuditEvent`;
   - en la base de datos: un **trigger** de PostgreSQL rechaza `UPDATE` y `DELETE` en `audit_events`, aunque alguien use SQL directo. (No bloquea `TRUNCATE`, que solo usan los tests y el reinicio de desarrollo.)
4. **Sin borrado físico de negocio:** `tenantDb` tiene una lista `NO_DELETE_MODELS` (hoy: `AuditEvent`; se ampliará con `Topic`, `Decision`, `Commitment`, `Document`… en F2) sobre la que rechaza `delete` y `deleteMany`.
5. **Datos sensibles fuera de la bitácora:** antes de guardar `before`/`after` (recorriendo objetos y arrays anidados), se eliminan las claves que contengan `password`, `secret`, `token` o `hash`, y las que terminen en la palabra `key` dentro de un nombre compuesto (`apiKey`, `api_key`, `privateKey`), sin distinguir mayúsculas. `key` solo o al inicio (`key` de `TenantSetting`/`Role`, `keyResultId`) no se elimina. Test obligatorio.
6. **Eventos sin cliente** (ingreso fallido con correo inexistente, usuario sin membresía): se registran como **log estructurado del servidor** (JSON con `type: "audit"`), no en `audit_events`. Se documenta como decisión D-015. En producción, la retención de logs la define el alojamiento.
7. **Configuración también se audita:** `applyTenantPack` registra un evento `config.tenant_pack_applied` (actor = sistema) con un resumen (unidades, roles, permisos y parámetros aplicados).
8. **Lectura de la bitácora:** función de servicio `listAuditEvents(ctx, filtros)` protegida por `assertCan(ctx, "audit.read")`, con filtros por entidad, actor, acción y rango de fechas, ordenada de más reciente a más antigua y paginada. (La pantalla llega con el expediente en F2.)

## 3. Datos
- Sin cambios de columnas. Migración `audit_append_only` con el trigger (SQL escrito a mano en la migración, creada con `--create-only`).
- Catálogo de acciones en `src/server/audit/actions.ts`.

## 4. Piezas técnicas
- `src/server/audit/audit.ts` — `audit(tx, ctx, …)` y la limpieza de datos sensibles.
- `src/server/audit/queries.ts` — `listAuditEvents`.
- `src/server/audit/actions.ts` — catálogo tipado (incluye los `auth.*` existentes).
- Ajustes en `tenant-db.ts` (reglas 3 y 4) y `tenant-pack/apply.ts` (regla 7).
- `docs/08-decisiones.md`: agregar D-015 (eventos sin cliente en log) — Kurt aprueba el texto.

## 5. Criterios de aceptación (tests)
- [x] `audit()` guarda el evento con `tenantId`, `actorId` y `requestId` del contexto.
- [x] Si la transacción falla después de `audit()`, no queda ni el cambio ni el evento.
- [x] `tenantDb(ctx).auditEvent.update/delete/upsert` → error.
- [x] `delete` sobre un modelo de `NO_DELETE_MODELS` → error.
- [x] `UPDATE` y `DELETE` por SQL directo sobre `audit_events` → error de la base de datos (trigger).
- [x] Claves sensibles eliminadas de `before`/`after`.
- [x] `applyTenantPack` registra un `config.tenant_pack_applied`.
- [x] `listAuditEvents` sin `audit.read` → `ForbiddenError`; con permiso → solo eventos de su cliente, filtrados y ordenados.
- [ ] El ingreso sigue registrando `auth.login_succeeded` (comprobación manual).
- [x] Lint, typecheck y test en verde.

## 6. Fuera de alcance
Pantalla de bitácora · exportación de la bitácora · firma criptográfica o encadenado de eventos (posible refuerzo futuro) · retención y archivado.
