# Estado de Decide Digital — 2026-12-22

Resumen para compartir con alguien que no ve el repositorio. Sale del código, de git y de los tests, no solo de `docs/`.

## 1. Repositorio
- Rama `feat/1-6-staging`, al día con `origin`. Último commit: `18aeda5` (2026-12-22). Sin commit: el arreglo del mensaje de error del servidor al ingresar (`src/lib/auth-errors.ts` y su test, spec 1.2 regla 9), el tiempo límite de la transacción de `applyTenantPack` y este archivo.
- `origin/main` = `db1dd26` (2026-12-06): merge del PR #5. **1.5 (auditoría) y 1.6 (CI y staging) ya están en `main`**. `4c6a790` y `18aeda5` todavía no están en `main`: hace falta otro PR.
- El `main` local está 5 commits por detrás de `origin/main` (falta un `git pull`).
- Commit local sin subir: `5b5ec75` en `feat/1-5-auditoria` (duplicado de un commit ya fusionado, más una hoja de cálculo personal). **No se debe subir.**
- `core.fileMode=false`: ya no aparecen como cambios los permisos de archivo de WSL.

## 2. Avance real vs. `docs/00-indice-avance.md`
- El índice dice **33 %** (F0 completa; F1: 1.1–1.5 hechos; 1.6 pendiente). Su última actualización es del 2026-11-20.
- En el código:
  - **1.1–1.5 tienen código y tests.** Esquema: `Tenant`, `TenantSetting`, `TenantCounter`, `OrgUnit`, `Role`, `RolePermission`, `Membership`, `AuditEvent` y las tablas de Better Auth (4 migraciones). Servidor: `tenantDb`, `getContext`, `can`/`assertCan`, auditoría con trigger de solo inserción y paquetes de cliente (`tenants/demo`, `tenants/ende-andina`).
  - **1.6 está programado, fusionado y publicado**. La app responde en staging con `noindex`. CI en GitHub: los runs #1 y #2 fallaron, del #3 al #7 pasan (incluido `18aeda5`).
  - **`deploy-staging` #1 (2026-12-22) terminó con éxito**: 122 tests en verde, 4 migraciones aplicadas en Supabase y la app publicada. Antes la base estaba vacía y el ingreso daba 500. Ahora un correo inexistente da 401, que es lo correcto. **Falta el seed**: 0 clientes y 0 usuarios. El primer intento falló con P2028: la transacción de `applyTenantPack` superó los 5 s por defecto contra la base remota. Se subió a 120 s; no se ha reintentado.
  - **Desvío de D-016**: el sitio de Netlify está conectado al repositorio y publica solo cada push a `main`. Por ese camino se publicó `db1dd26` antes, sin migrar la base.
- Diferencias con el índice:
  - Dice 1.6 «Pendiente»: es correcto, faltan el seed y la prueba de ingreso.
  - Dice 1.5 «Hecho», pero quedan 4 verificaciones manuales de 1.5 y 1 de 1.4.
  - `test:e2e` sigue siendo un marcador («se configura en el punto 1.3»): Playwright no está instalado y le corresponde ahora a 4.2.
  - `CLAUDE.md` menciona `src/server/modules/` y `src/lib/dates.ts`, que todavía no existen. Es esperable, porque F2 no empezó.
  - Según `09-plan-y-calendario.md`, al 21-dic se esperaba 78–90 %. El avance real es 33 % (35 % al cerrar 1.6): unas 4 semanas de atraso.

## 3. Verificación (hoy, sobre `18aeda5` + cambios sin commit)
- `npm run lint` → OK. `npm run typecheck` (`next typegen && tsc`) → OK.
- `npm run test` → **la suite completa no se ejecutó en local**: Docker Desktop está apagado. El test nuevo `src/lib/auth-errors.test.ts` pasa (3/3) con una configuración sin base de datos. La suite completa pasa en el CI de GitHub (122 tests en `deploy-staging` #1). El cambio en `apply.ts` aún no tiene tests ejecutados (falta push o Docker).
- Revisado en el navegador: GitHub Actions, secretos del repo (solo nombres), Netlify (despliegues, variables por nombre y alcance, log de funciones) y Supabase (estado y tablas).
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
- Bloqueo: **seed de staging pendiente**. Kurt debe reintentarlo con el arreglo de `apply.ts` (con la cadena Session pooler). Docker local sigue apagado (abrir Docker Desktop y luego `docker compose up -d`).
- Criterio de 1.6 pendiente: ingreso + 2FA + salida en staging.
- Preguntas para Kurt:
  1. ¿Se mantiene la conexión de Netlify con GitHub (D-016 nueva) o se desconecta como dice D-016?
  2. ¿Se rehace `09-plan-y-calendario.md` con el atraso real?
  3. ¿Se borran las ramas locales `feat/1-5-auditoria` y `feat/1-3-contexto-y-aislamiento`?
- Siguiente paso: hacer el seed de staging, probar el ingreso con `gg@ende-andina.demo.local` y hacer las verificaciones manuales de 1.4 y 1.5. Luego marcar 1.6 «Hecho» (35 %, Hito A), abrir un PR con los commits pendientes y escribir la spec de 2.1 (Temas).
