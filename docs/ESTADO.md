# Estado de Decide Digital — 2026-12-22

Resumen para compartir con alguien que no ve el repositorio. Sale del código, de git y de los tests, no solo de `docs/`.

## 1. Repositorio
- Rama `feat/1-6-staging`, al día con `origin`. Último commit: `4c6a790` (2026-12-22) «docs: añadir ESTADO.md y pedir su actualización al terminar cada tarea». Solo este archivo queda sin commit.
- `origin/main` = `db1dd26` (2026-12-06): merge del PR #5. **1.5 (auditoría) y 1.6 (CI y staging) ya están en `main`**. `4c6a790` todavía no está en `main`: hace falta otro PR.
- El `main` local está 5 commits por detrás de `origin/main` (falta un `git pull`).
- Commit local sin subir: `5b5ec75` en `feat/1-5-auditoria` (duplicado de un commit ya fusionado, más una hoja de cálculo personal). **No se debe subir.**
- `core.fileMode=false`: ya no aparecen como cambios los permisos de archivo de WSL.

## 2. Avance real vs. `docs/00-indice-avance.md`
- El índice dice **33 %** (F0 completa; F1: 1.1–1.5 hechos; 1.6 pendiente). Su última actualización es del 2026-11-20.
- En el código:
  - **1.1–1.5 tienen código y tests.** Esquema: `Tenant`, `TenantSetting`, `TenantCounter`, `OrgUnit`, `Role`, `RolePermission`, `Membership`, `AuditEvent` y las tablas de Better Auth (4 migraciones). Servidor: `tenantDb`, `getContext`, `can`/`assertCan`, auditoría con trigger de solo inserción y paquetes de cliente (`tenants/demo`, `tenants/ende-andina`).
  - **1.6 está programado y fusionado**: `ci.yml`, `deploy-staging.yml`, `netlify.toml` y `noindex` también en `next.config.ts`. D-016 está registrada. Sin embargo, la spec sigue como «Borrador», no tiene ningún criterio marcado y no hay evidencia de CI en verde ni de un despliegue.
- Diferencias con el índice:
  - Dice 1.5 «Hecho», pero quedan 4 verificaciones manuales de 1.5 y 1 de 1.4.
  - `test:e2e` sigue siendo un marcador («se configura en el punto 1.3»): Playwright no está instalado y le corresponde ahora a 4.2.
  - `CLAUDE.md` menciona `src/server/modules/` y `src/lib/dates.ts`, que todavía no existen. Es esperable, porque F2 no empezó.
  - Según `09-plan-y-calendario.md`, al 21-dic se esperaba 78–90 %. El avance real es 33 % (35 % al cerrar 1.6): unas 4 semanas de atraso.

## 3. Verificación (hoy, sobre `4c6a790`)
- `npm run lint` → OK. `npm run typecheck` (`next typegen && tsc`) → OK.
- `npm run test` → **no se ejecutó en local**: `DatabaseNotReachable`, porque Docker Desktop está apagado. La suite tiene al menos 89 casos en 8 archivos. **Que pasen depende del CI de GitHub, que corre en cada push y tiene su propio Postgres.**
- CI y deploy-staging en GitHub: no se pudieron consultar (no hay `gh`). Se revisan en Actions → «CI» y «deploy-staging».
- Búsqueda de secretos en `HEAD` (Supabase, cadenas `postgres://` con clave, tokens de Netlify, `BETTER_AUTH_SECRET`): 0 coincidencias. Ningún `.env` aparece en el historial.

## 4. Decisiones y TODO(levantamiento)
- Decisiones vigentes clave (`docs/08-decisiones.md`):
  - D-002: monolito modular Next.js 16.
  - D-003: PostgreSQL + Prisma 7.
  - D-004: multi-cliente por `tenantId`.
  - D-005: Better Auth sin plugin `organization`.
  - D-006: autorización en servidor.
  - D-007: auditoría de solo inserción.
  - D-014: producto + carpeta `tenants/`.
  - D-015: eventos sin cliente van al log del servidor.
  - D-016: staging en Netlify Free vía GitHub Actions + Supabase Free, sin servicios pagos.
- Propuestas (D-001 nombre, D-004 producción) y pendientes P-01..P-09: los deciden ENDE Andina o Gastón (alojamiento, SSO, IA, correo, quién valida y quién decide, ciclo de resultados).
- `TODO(levantamiento)` abiertos en el código:
  - `src/server/context.ts`: ¿cuentan las unidades inactivas en el alcance?
  - `src/server/auth/auth.ts`: bloqueo por códigos 2FA fallidos (hoy 10 intentos / 15 min).
  - `src/server/auth/membership.ts`: elegir cliente activo si un usuario tiene varios.
  - `docs/specs/1-2-autenticacion.md`: política de contraseñas y duración de sesión.
- `tenants/ende-andina/README.md` sigue entero como hipótesis [H].

## 5. Bloqueos, preguntas y siguiente paso
- Bloqueos: ninguno técnico. Para verificar desde aquí faltan `gh` y Docker encendido.
- Criterios de 1.6 por comprobar: CI en verde en un PR, «Run workflow» publica, ingreso + 2FA + salida en staging, `X-Robots-Tag: noindex` en la respuesta.
- Preguntas para Kurt:
  1. ¿Hubo ya algún run de deploy-staging? ¿Cuál es la URL de staging?
  2. ¿Están cargados en GitHub `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID` y `STAGING_DIRECT_URL`?
  3. ¿Se rehace `09-plan-y-calendario.md` con el atraso real?
  4. ¿Se borran las ramas locales `feat/1-5-auditoria` y `feat/1-3-contexto-y-aislamiento`?
- Siguiente paso: comprobar los criterios de 1.6 y hacer las verificaciones manuales de 1.4 y 1.5. Luego marcar 1.6 «Hecho» (35 %, Hito A), abrir un PR para `4c6a790` y escribir la spec de 2.1 (Temas).
