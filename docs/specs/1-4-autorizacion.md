# Spec 1.4 — Autorización: permisos, alcance y condiciones

| Campo | Valor |
|---|---|
| Punto del índice | 1.4 (5%) |
| Estado | Borrador para revisión de Kurt |
| Depende de | 1.3 (`getContext`, `tenantDb`, errores de dominio) |

## 1. Objetivo
Una sola función decide si un usuario **puede** hacer una acción sobre un recurso: `can(ctx, permiso, recurso)`. Combina el **rol** (qué permisos tiene), el **alcance** (sobre qué unidades) y una **condición** (su relación con el recurso: ¿es el responsable?, ¿el proponente?, ¿el validador?). Las celdas "◐" de la matriz de `05-roles-y-permisos.md` dejan de ser comentarios y pasan a ser **datos configurables por cliente**.

## 2. Historias
- Como **gerente de área**, puedo registrar avances de un compromiso **solo si soy su responsable**.
- Como **Secretaría**, puedo registrar avances de cualquier compromiso (rol sin condición).
- Como **Omicrón**, quiero que otro cliente pueda tener reglas distintas (por ejemplo, que Secretaría también deba ser responsable) **sin tocar el código**.

## 3. Modelo de autorización (tres capas)

| Capa | Pregunta | Dónde vive |
|---|---|---|
| **Permiso** | ¿El rol tiene esta acción? | `RolePermission.permission` (catálogo en código) |
| **Alcance** | ¿El recurso pertenece a una unidad que el usuario puede ver? | `Role.scope`: `OWN_UNIT` → su unidad y dependientes (`ctx.membership.orgUnitIds`); `ALL_UNITS` → todas |
| **Condición** | ¿Qué relación tiene el usuario con el recurso? | `RolePermission.condition` (nuevo): `NONE` · `IS_RESPONSIBLE` · `IS_PROPOSER` · `IS_VALIDATOR` |

Más **reglas de producto** que valen para todos los clientes (código, no configuración):
- **Segregación de funciones:** quien envió un compromiso a cierre no puede validarlo, aunque su rol y condición lo permitan.
- Los permisos `admin.*` y `audit.read` no dependen de unidad.

## 4. Reglas
1. `can(ctx, permission, resource?)` devuelve `true` solo si se cumplen **las tres capas** y las reglas de producto.
2. `assertCan(...)` lanza `ForbiddenError` si `can` es falso. Todo servicio de negocio empieza con `assertCan` (regla 2 de `CLAUDE.md`).
3. El **recurso** se describe con un objeto neutro (no depende de tablas que aún no existen):

```ts
type AuthzResource = {
  orgUnitId?: string;            // unidad dueña (para el alcance)
  responsibleUserId?: string;    // IS_RESPONSIBLE
  proposedById?: string;         // IS_PROPOSER
  validatorUserId?: string;      // IS_VALIDATOR
  submittedForReviewById?: string; // segregación de funciones
};
```

4. Si un permiso tiene condición y el recurso **no trae el dato** necesario para evaluarla → `false` (se niega por defecto).
5. Si el rol es `OWN_UNIT` y el recurso trae `orgUnitId` fuera de su alcance → `false`.
6. `scopeWhere(ctx)` devuelve el filtro para listados: `OWN_UNIT` → `{ orgUnitId: { in: orgUnitIds } }`; `ALL_UNITS` → `{}`. (Lo usarán los módulos de F2; el aislamiento por cliente ya lo da `tenantDb`.)
7. `ctx.membership.permissions` pasa de `Set` a `Map<permiso, condición>`.
8. En la interfaz, `can()` puede usarse para **ocultar** botones (comodidad). La barrera real es `assertCan` en el servidor.

## 5. Datos
- Enum nuevo `PermissionCondition` (`NONE`, `IS_RESPONSIBLE`, `IS_PROPOSER`, `IS_VALIDATOR`) y columna `RolePermission.condition` con valor por defecto `NONE`. Migración `permission_conditions`.
- Paquetes de cliente: cada permiso puede escribirse como texto (`"topic.read"` = sin condición) o como objeto (`{ permission: "commitment.update", condition: "IS_RESPONSIBLE" }`). `applyTenantPack` sincroniza también la condición.
- Condiciones para ENDE Andina y Demo (de la matriz v0):

| Rol | Permiso | Condición |
|---|---|---|
| GENERAL_MANAGER | `commitment.update`, `commitment.submit_review` | IS_RESPONSIBLE |
| GENERAL_MANAGER | `commitment.validate` | IS_VALIDATOR |
| SECRETARIAT | `commitment.validate` | IS_VALIDATOR |
| AREA_MANAGER | `topic.withdraw` | IS_PROPOSER |
| AREA_MANAGER | `commitment.update`, `commitment.reschedule`, `commitment.submit_review` | IS_RESPONSIBLE |
| AREA_MANAGER | `commitment.validate` | IS_VALIDATOR |
| Resto | — | NONE |

(La "◐ su unidad" de gerentes y apoyo la cubre el alcance `OWN_UNIT`. "◐ con justificación" de `topic.urgency_exception` es una regla de validación del módulo de temas, no de autorización.)

## 6. Piezas técnicas
- `src/server/authz/conditions.ts` — catálogo de condiciones y su evaluación.
- `src/server/authz/can.ts` — `can`, `assertCan`, `scopeWhere`.
- Ajustes en `context.ts` (Map), `tenant-pack/types.ts` y `apply.ts`, ambos paquetes de `tenants/`.

## 7. Criterios de aceptación (tests)
- [ ] **Tests puros** de `can` (sin base de datos) para cada capa: sin permiso → no; fuera de alcance → no; condición no cumplida → no; dato faltante → no; todo cumplido → sí.
- [ ] Segregación: el usuario que envió a cierre no puede validar, aunque sea el validador.
- [ ] **Test de matriz** (`tests/authz-matrix.test.ts`): construye un contexto por cada rol de ENDE Andina desde su paquete y comprueba, en una tabla, cada celda de la matriz v0 de `05-roles-y-permisos.md` (✔, ◐ con y sin la condición, —).
- [ ] `applyTenantPack` guarda las condiciones; ejecutarlo dos veces no duplica ni pierde condiciones.
- [ ] `assertCan` lanza `ForbiddenError`.
- [ ] `scopeWhere` devuelve el filtro correcto para ambos alcances.
- [ ] Lint, typecheck y test en verde.

## 8. Fuera de alcance
Temas reservados (`confidentiality`): se implementan con el módulo de temas (2.1) · "temas en agenda donde participa" para `topic.read`: con reuniones (2.3) · pantalla de administración de roles.
