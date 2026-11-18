# Spec 1.3 — Contexto de cliente y aislamiento de datos

| Campo | Valor |
|---|---|
| Punto del índice | 1.3 (5%) |
| Estado | Borrador para revisión de Kurt |
| Depende de | 1.1 (esquema núcleo), 1.2 (sesión y membresías) |

## 1. Objetivo
Garantizar que **ningún usuario pueda leer ni modificar datos de otro cliente**, aunque manipule URLs o identificadores, y dejar un **contexto de petición** (`ctx`) que todo el código de negocio usará a partir de ahora. Es la base del modelo multi-cliente: si esto falla, falla el producto.

## 2. Historias
- Como **Omicrón**, quiero que un usuario de ENDE Andina nunca vea datos de otro cliente, para poder ofrecer el producto a varias entidades con confianza.
- Como **desarrollador (o agente de IA)**, quiero que el aislamiento sea automático y que el código incorrecto falle en desarrollo, para no depender de acordarme de filtrar.

## 3. Reglas
1. Toda petición autenticada de negocio obtiene su contexto con `getContext()`. Sin sesión válida con doble factor → redirige como en 1.2. Sin **membresía activa** → `/sin-acceso`.
2. El `tenantId` del contexto sale **siempre** de la membresía en la base de datos, nunca de la URL, de un formulario ni de una cookie editable.
3. Todo acceso a tablas de negocio pasa por `tenantDb(ctx)`, que añade el `tenantId` automáticamente:
   - en lecturas (`findMany`, `findFirst`, `findUnique`, `count`, `aggregate`, `groupBy`): filtro `tenantId = ctx.tenantId`;
   - en `update`, `updateMany`, `delete`, `deleteMany`, `upsert`: el mismo filtro en el `where`;
   - en `create`, `createMany`: fija `tenantId = ctx.tenantId`; si el dato trae otro `tenantId`, **lanza error**.
4. Modelos con `tenantId` (se filtran): `TenantSetting`, `TenantCounter`, `OrgUnit`, `Role`, `RolePermission`, `Membership`, `AuditEvent` y todos los que se agreguen después con `tenantId`. Modelos sin `tenantId` (no se filtran, y **no** se acceden desde módulos de negocio): `Tenant` y las tablas de Better Auth.
5. **Escrituras anidadas** (crear o conectar registros relacionados dentro de otra escritura) no están cubiertas por la extensión. Regla para los servicios: no usar escrituras anidadas entre modelos de negocio; si se necesitan, validar a mano y cubrir con test.
6. El cliente base (`src/server/db.ts`) solo puede importarse en: `src/server/tenant-db.ts`, `src/server/auth/**`, `src/server/tenant-pack/**`, `src/server/audit/**` y `prisma/seed.ts`. Una regla de ESLint lo impide en el resto.
7. `src/` no puede importar nada de `tenants/` (regla 10 de `CLAUDE.md`). Regla de ESLint.
8. Un recurso de otro cliente se comporta como **inexistente** (no "prohibido"): no se revela que existe.

## 4. Datos
Sin cambios de esquema. El contexto se calcula con lo que ya existe:

```ts
type Ctx = {
  userId: string;
  tenantId: string;
  tenant: { slug: string; name: string; timezone: string };
  membership: {
    id: string;
    roleKey: string;
    scope: "OWN_UNIT" | "ALL_UNITS";
    orgUnitId: string;
    orgUnitIds: string[];      // su unidad + todas las dependientes (para OWN_UNIT en 1.4)
    permissions: ReadonlySet<string>;
  };
  requestId: string;
};
```

`getContext()` se memoriza por petición (`cache` de React) para no repetir consultas.

## 5. Piezas técnicas
- `src/server/context.ts` — `getContext()` y el tipo `Ctx`.
- `src/server/tenant-db.ts` — `tenantDb(ctx)`: cliente Prisma extendido con `$extends({ query: … })` según la regla 3. Lista de modelos de negocio en una constante; un test verifica que **todo modelo del esquema con campo `tenantId` está en la lista** (así no se olvida uno nuevo).
- `src/server/errors.ts` — errores de dominio: `UnauthenticatedError`, `NoMembershipError`, `ForbiddenError`, `NotFoundError`, `ValidationError`, `InvalidTransitionError`, `TenantMismatchError`.
- `eslint.config.mjs` — reglas `no-restricted-imports` de las reglas 6 y 7.
- La página de inicio `(app)/page.tsx` pasa a usar `getContext()` para mostrar cliente, unidad y rol.

## 6. Tests (se configura Vitest en este punto)
- **Vitest** para tests de unidad e integración. Base de datos de prueba separada `decide_test` en el mismo contenedor Postgres; `.env.test` con su `DATABASE_URL`.
- Preparación global: `prisma migrate deploy` contra `decide_test` (no `reset`: Prisma bloquea `reset` desde agentes de IA). Entre tests, vaciar tablas con `TRUNCATE … CASCADE`.
- Utilidades en `tests/helpers/`: fábricas (`createTenant`, `createOrgUnit`, `createRole`, `createUserWithMembership`) y `ctxFor(userId)`.
- Scripts: `npm run test` (Vitest), `npm run test:watch`.

## 7. Criterios de aceptación (tests automáticos)
Con dos clientes A y B, cada uno con unidades, roles y un usuario:
- [ ] `findMany` de `OrgUnit` con contexto de A devuelve solo unidades de A.
- [ ] `findFirst` / `findUnique` con el `id` de una unidad de B, desde A → `null`.
- [ ] `update` y `delete` del `id` de una unidad de B, desde A → no modifican nada (error de "no encontrado").
- [ ] `updateMany` / `deleteMany` sin filtro desde A → solo afectan a A.
- [ ] `create` con `tenantId` de B desde A → lanza `TenantMismatchError`; sin `tenantId` → se crea en A.
- [ ] `count` desde A cuenta solo A.
- [ ] Todo modelo del esquema con `tenantId` está en la lista de `tenantDb` (test de cobertura).
- [ ] `getContext()` de un usuario sin membresía activa → `NoMembershipError`; con membresía inactiva o vencida (`endsAt` pasado) → igual.
- [ ] `orgUnitIds` incluye la unidad y sus descendientes (árbol de 3 niveles).
- [ ] ESLint falla si un archivo de `src/app/` importa `@/server/db`, y si `src/` importa de `tenants/`.
- [ ] `npm run lint`, `npm run typecheck` y `npm run test` en verde.

## 8. Fuera de alcance
Permisos por acción (1.4) · auditoría automática de escrituras (1.5) · Row Level Security de PostgreSQL (posterior, como segunda barrera) · tests E2E con Playwright (F4).
