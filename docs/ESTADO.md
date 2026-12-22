# Estado de Decide Digital — 2026-12-22

Resumen para compartir con alguien que no ve el repositorio. Sale del código, de git y de los tests, no solo de `docs/`.

## 1. Repositorio
- Rama `feat/1-6-staging`, al día con `origin`. Último commit: `8b6997f` (2026-12-06) «fix(ci): generar tipos de rutas de Next antes del typecheck». No hay commits en los últimos 16 días.
- `main` (local y `origin`) sigue en `3a53147`: merge de 1.4. **La auditoría (1.5) y el staging (1.6) aún no están en `main`**. 1.5 solo está en esta rama porque no se subió `feat/1-5-auditoria` ni se abrió su PR.
- Sin cambios de contenido sin commit. `git status` marca 116 archivos, pero solo cambia el bit de ejecución (copia en WSL); `git diff` da 0 líneas. Archivo nuevo sin commit: este `docs/ESTADO.md`.

## 2. Avance real vs. `docs/00-indice-avance.md`
- El índice dice **33 %** (F0 completa; F1: 1.1–1.5 hechos; 1.6 pendiente), con última actualización 2026-11-20.
- Lo que hay en el código:
  - **1.1–1.5 existen y tienen tests**. Esquema: `Tenant`, `TenantSetting`, `TenantCounter`, `OrgUnit`, `Role`, `RolePermission`, `Membership`, `AuditEvent` y las tablas de Better Auth. Hay 4 migraciones.
  - Servidor: `tenantDb`, `getContext`, `can`/`assertCan`, auditoría con trigger de solo inserción y aplicación de paquetes de cliente (`tenants/demo`, `tenants/ende-andina`).
  - **1.6 está programado** (`ci.yml`, `deploy-staging.yml`, `netlify.toml`, cabecera `noindex`; D-016 ya registrada), pero ningún criterio de la spec 1.6 está marcado. La spec sigue como «Borrador» y el índice no lo menciona.
- Diferencias con el índice:
  - Dice 1.5 «Hecho», pero 1.5 no está en `main` y le quedan 4 verificaciones manuales sin hacer.
  - `test:e2e` sigue siendo un marcador («se configura en el punto 1.3»): Playwright no está instalado y nadie lo replanificó (ahora cae en 4.2).
  - `CLAUDE.md` menciona `src/server/modules/` y `src/lib/dates.ts`, que todavía no existen. Es esperable, porque F2 no empezó.
  - Según `09-plan-y-calendario.md`, al 21-dic se esperaba 78–90 %. El avance real es 33 % (35 % con 1.6): unas 4 semanas de atraso. F2 (temas, respaldos, reuniones, decisiones) no empezó.

## 3. Verificación (hoy, 2026-12-22)
- `npm ci` (dependencias del lockfile) → OK. `npm run lint` → OK, sin errores. `npm run typecheck` (`next typegen && tsc`) → OK.
- `npm run test` (Vitest) **no se pudo ejecutar**: Postgres no responde porque Docker Desktop está apagado (`DatabaseNotReachable` en `tests/global-setup.ts`). La suite tiene al menos 89 casos en 8 archivos: aislamiento, permisos y matriz v0, auditoría, contexto, paquete de cliente y reglas de ESLint. **No está verificado que pasen hoy.**
- El CI de GitHub tampoco se pudo consultar, porque `gh` no está instalado. Lo terminado según el índice (1.1–1.5) quedó verificado en su momento con tests. Faltan verificaciones manuales: 1.4 (sabotaje de segregación) y 1.5 (reinicio, bitácora, no edición, sabotaje).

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
  - D-016: staging en Netlify Free vía GitHub Actions + Supabase Free, sin pagar servicios.
- Propuestas (D-001 nombre, D-004 producción) y pendientes P-01..P-09: los deciden ENDE Andina o Gastón (alojamiento, SSO, IA, correo, quién valida y quién decide, ciclo de resultados).
- `TODO(levantamiento)` abiertos en el código:
  - `src/server/context.ts`: ¿cuentan las unidades inactivas en el alcance?
  - `src/server/auth/auth.ts`: umbral y duración del bloqueo por códigos 2FA fallidos (hoy 10 intentos / 15 min).
  - `src/server/auth/membership.ts`: elegir cliente activo si un usuario tiene varios (hoy se usa la membresía más antigua).
  - `docs/specs/1-2-autenticacion.md`: política de contraseñas y duración de sesión.
- `tenants/ende-andina/README.md` sigue entero como hipótesis [H].

## 5. Bloqueos, preguntas y siguiente paso
- Bloqueos: ninguno técnico. Para cerrar 1.6 falta configurar las cuentas de Netlify y Supabase, cargar los secretos en GitHub, hacer el primer despliegue y el seed manual.
- Preguntas para Kurt:
  1. ¿Se hizo ya algún despliegue de staging y pasó el CI en GitHub?
  2. ¿Se fusiona 1.5 + 1.6 a `main` en un solo PR desde esta rama?
  3. ¿Se rehace el calendario de `09-plan` con el atraso real?
  4. ¿Se normaliza el bit de ejecución (`git config core.fileMode false`)?
- Siguiente paso: cerrar 1.6 con su checklist y las verificaciones manuales de 1.4 y 1.5, fusionar a `main` (Hito A, 35 %), actualizar el índice y escribir la spec de 2.1 (Temas).
