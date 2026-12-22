# Estado de Decide Digital — 2026-12-22

Resumen para compartir con alguien que no ve el repositorio. Sale del código, de git y de los tests, no solo de `docs/`.

## 1. Repositorio
- Rama `feat/1-6-staging`. Último commit: `a9fce62` (2026-12-22), «fix(tenant-pack): ampliar el tiempo límite de la transacción para bases remotas». Está 1 commit por delante de `origin` (sin push).
- Sin commit: cierre de 1.6 en el índice y en la spec 1.6, y este archivo.
- `origin/main` = `db1dd26` (PR #5, con 1.5 y 1.6). Los 3 commits de la rama que aún no están en `main` van en el próximo PR.
- El `main` local está 5 commits por detrás de `origin/main` (falta un `git pull`).
- Ramas locales viejas `feat/1-3-contexto-y-aislamiento` y `feat/1-5-auditoria`: se van a borrar (no se suben).

## 2. Avance real vs. `docs/00-indice-avance.md`
- El índice dice **35 %**: F0 y F1 completas, **Hito A**. Lo actualicé hoy y coincide con el código.
- Hecho y comprobado:
  - **1.1–1.5**: esquema núcleo y Better Auth (4 migraciones), doble factor, `tenantDb`/`getContext`, `can`/`assertCan` con la matriz v0, auditoría de solo inserción y paquetes de cliente (`tenants/demo`, `tenants/ende-andina`).
  - **1.6**: CI en cada push; `deploy-staging` #1 (2026-12-22) aplicó las migraciones en Supabase y publicó en Netlify. Seed manual: 2 clientes, 10 usuarios demo, 114 permisos. Kurt ingresó con doble factor en staging. `noindex` está comprobado.
- Arreglos de hoy:
  - Un 500 al ingresar ya no se muestra como «contraseña incorrecta» (`src/lib/auth-errors.ts`; spec 1.2, regla 9).
  - La transacción de `applyTenantPack` admite hasta 120 s. Contra la base remota superaba los 5 s y el seed fallaba (P2028).
- Diferencias con lo planificado:
  - Netlify publica cada push a `main` sin migrar la base. Si una versión trae migraciones nuevas, hay que ejecutar `deploy-staging`.
  - Quedan verificaciones manuales sin hacer: 4 de 1.5 y 1 de 1.4.
  - `test:e2e` es un marcador; Playwright llega en 4.2.
  - Calendario (`09-plan-y-calendario.md`) **en pausa**: no hay noticias de la firma ni del jefe. F2 no empezó.

## 3. Verificación (hoy)
- `npm run lint` → OK. `npm run typecheck` → OK.
- `npm run test` → **no se ejecutó en local**: Docker Desktop está apagado y la suite necesita Postgres.
- CI de GitHub: 122 tests en verde (`deploy-staging` #1, sobre `main`). El test nuevo `src/lib/auth-errors.test.ts` pasa en local (3/3) sin base de datos.
- **El cambio de `apply.ts` aún no tiene tests ejecutados**; los correrá el CI al hacer push.
- Secretos: 0 coincidencias en `HEAD`; ningún `.env` en el historial.

## 4. Decisiones y TODO(levantamiento)
- Decisiones vigentes clave:
  - D-002: monolito Next.js 16.
  - D-003: PostgreSQL + Prisma 7.
  - D-004: multi-cliente por `tenantId`.
  - D-005: Better Auth sin `organization`.
  - D-006: autorización en servidor.
  - D-007: auditoría de solo inserción.
  - D-014: producto + `tenants/`.
  - D-015: eventos sin cliente van al log del servidor.
  - D-016: staging en Netlify Free + Supabase Free.
- Pendientes externos: P-01..P-09 (alojamiento, SSO, IA, correo, quién valida y quién decide, ciclo de resultados).
- `TODO(levantamiento)` abiertos:
  - `src/server/context.ts`: ¿cuentan las unidades inactivas?
  - `src/server/auth/auth.ts`: bloqueo 2FA (hoy 10 intentos / 15 min).
  - `src/server/auth/membership.ts`: elegir cliente activo si un usuario tiene varios.
  - Spec 1.2: política de contraseñas y duración de sesión.
  - `tenants/ende-andina/README.md` sigue entero como hipótesis [H].

## 5. Bloqueos, preguntas y siguiente paso
- Bloqueos: ninguno. Para tests locales: abrir Docker Desktop y luego `docker compose up -d`.
- Preguntas para Kurt: ninguna abierta.
- Siguiente paso: push y PR de `feat/1-6-staging` a `main`, verificaciones manuales de 1.4 y 1.5, y spec de 2.1 (Temas).
