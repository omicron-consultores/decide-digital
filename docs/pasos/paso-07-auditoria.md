# Paso 07 — Auditoría de solo inserción

**Punto del índice:** 1.5 (2%) · **Tiempo estimado:** 1,5–2,5 h · **Rama:** `feat/1-5-auditoria` · **Spec:** `docs/specs/1-5-auditoria.md`

## Qué vas a aprender

### Bitácora de solo inserción
Un registro de auditoría que se puede editar no prueba nada. Por eso la tabla `audit_events` solo acepta **insertar**. Lo garantizamos dos veces:
1. **En la aplicación:** `tenantDb` rechaza actualizar o borrar eventos.
2. **En la base de datos:** un **trigger** (una regla que PostgreSQL ejecuta automáticamente antes de cada operación) rechaza `UPDATE` y `DELETE`, aunque alguien conecte directo a la base con SQL.

Esto es **defensa en profundidad**: si una barrera falla, queda la otra.

### Misma transacción
El evento se escribe en la **misma transacción** que el cambio: o se guardan los dos, o ninguno. Nunca habrá un cambio sin su huella, ni una huella de un cambio que no ocurrió.

### Migración con SQL a mano
Prisma no sabe crear triggers. Se genera una migración vacía (`--create-only`), se escribe el SQL del trigger dentro y luego se aplica. Es la forma normal de agregar a la base cosas que el ORM no modela.

---

## 1. Preparación

```bash
git checkout main && git pull
git checkout -b feat/1-5-auditoria
docker compose up -d
```

Los archivos nuevos (`docs/specs/1-5-auditoria.md`, este paso y `docs/pasos/guia-revisar-tests.md`) ya están en tu carpeta y se van con el commit.

## 2. Prompt para Claude Code (sesión nueva)

```
Lee CLAUDE.md y docs/specs/1-5-auditoria.md completa. Tarea: implementar el punto 1.5 según esa spec.

Restricciones:
- La migración "audit_append_only" se crea con `prisma migrate dev --create-only` y contiene el SQL del trigger escrito a mano (función plpgsql + trigger BEFORE UPDATE OR DELETE en audit_events que lanza una excepción). Después aplícala y ejecuta prisma generate. No uses migrate reset.
- audit(tx, ctx, ...) se llama dentro de la transacción del cambio. Reutiliza recordAudit si conviene, sin duplicar lógica.
- Catálogo de acciones tipado en src/server/audit/actions.ts; actualiza src/server/auth/audit.ts para usarlo.
- Agrega NO_DELETE_MODELS en tenant-db.ts (hoy solo AuditEvent) y las restricciones de escritura sobre AuditEvent.
- Propón el texto de la decisión D-015 para docs/08-decisiones.md y espera mi aprobación antes de escribirlo.
- Sin dependencias nuevas.

Antes de tocar archivos, muéstrame el plan y espera mi aprobación. Al terminar: lint, typecheck y test en verde; muéstrame la salida de npm run test y el SQL de la migración. `npm run db:reset` lo ejecuto yo. Luego marca el 1.5 como Hecho en docs/00-indice-avance.md (avance 33%), commit (incluye los docs nuevos), push y enlace del PR.
```

## 3. Qué revisar
- [ ] **El SQL de la migración** (`prisma/migrations/*_audit_append_only/migration.sql`): una función que lanza una excepción y un trigger `BEFORE UPDATE OR DELETE ON audit_events`. Debería ser corto (10–20 líneas).
- [ ] `audit()` no recibe `tenantId` ni `actorId` como parámetros: los toma del `ctx` (así no se pueden falsear).
- [ ] La limpieza de datos sensibles tiene su test.
- [ ] El texto de D-015 dice claramente qué eventos van al log y por qué.
- [ ] Sigue la `guia-revisar-tests.md`, incluida la **prueba de sabotaje**: comenta en `tenant-db.ts` la restricción que impide modificar `AuditEvent`, ejecuta `npm run test` y confirma que un test falla. Luego deshaz el cambio.

## 4. Verificación
```bash
npm run db:reset
npm run test
npm run dev
```
En la app: ingresa y sal. Luego abre Prisma Studio (`npx prisma studio`), tabla `audit_events`: deben aparecer `auth.login_succeeded`, `auth.logout` y `config.tenant_pack_applied` (del seed). Intenta **editar** un evento desde Prisma Studio: la base debe rechazarlo. Esa es la prueba visible del trigger.

## ✅ Criterio de hecho (1.5)
Tests en verde, trigger comprobado en Prisma Studio, PR fusionado. **1.5 → avance 33%.** Siguiente: 1.6 (staging en Netlify) → **Hito A (35%)**.
