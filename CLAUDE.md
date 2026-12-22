# CLAUDE.md — Decide Digital (`decide-digital`)

Instrucciones para agentes de IA (Claude Code, Codex) que trabajan en este repositorio. Léelas completas antes de cada tarea.

## Qué es este proyecto

**Decide Digital** es una plataforma web multi-cliente que gestiona de forma trazable el ciclo completo de una decisión institucional: tema → respaldos → reunión → decisión → compromiso → seguimiento → evidencia → cierre. Es un producto base propiedad de Omicrón. El primer cliente es la **implementación ENDE Andina**. Clientes objetivo: entidades públicas y semipúblicas de Bolivia.

El responsable humano es Kurt (desarrollador web, en transición a Product Owner / líder técnico). **Explica brevemente lo que haces y por qué** cuando introduzcas un patrón o herramienta nueva: Kurt debe poder defender cada decisión.

## Antes de programar, lee

1. `docs/00-indice-avance.md` — qué punto estamos haciendo y su criterio de hecho.
2. La spec del punto en `docs/specs/` (si existe).
3. `docs/06-arquitectura.md` — estructura y patrones obligatorios.
4. Según la tarea: `docs/04-modelo-de-datos.md`, `docs/03-ciclo-de-estados.md`, `docs/05-roles-y-permisos.md`, `docs/02-glosario.md`.

Si la tarea contradice los documentos, **detente y pregunta**. No inventes reglas de negocio: si falta información, deja un `TODO(levantamiento):` y avisa.

## Comandos

```bash
docker compose up -d          # Postgres, SeaweedFS (S3), Mailpit
npm run dev                   # app en http://localhost:3000
npx prisma migrate dev        # aplicar migraciones (luego: npx prisma generate)
npx prisma generate           # regenerar cliente (Prisma 7 no lo hace solo)
npx prisma db seed            # datos iniciales
npm run test                  # Vitest
npm run test:e2e              # Playwright
npm run lint && npm run typecheck
```

Mailpit (correos de desarrollo): http://localhost:8025 · Almacenamiento S3 (SeaweedFS): http://localhost:8333

## Reglas no negociables

1. **Aislamiento por cliente.** Todo acceso a datos de negocio usa `tenantDb(ctx)` (`src/server/tenant-db.ts`). Nunca `prisma` directo en módulos ni pantallas. Nunca `findUnique` solo por `id` en tablas de negocio: usa `findFirst` con `id` (el `tenantId` lo añade la extensión).
2. **Autorización en servidor.** Toda acción de un servicio empieza con `assertCan(ctx, '<permiso>', recurso)`. Ocultar botones en la UI es comodidad, no seguridad.
3. **Validación con Zod** de toda entrada en el servidor (`schemas.ts` del módulo).
4. **Transiciones de estado** solo mediante la máquina de estados del módulo (`state.ts`). Nunca asignar `status` directamente.
5. **Auditoría.** Toda escritura de negocio llama a `audit(tx, ctx, ...)` (`src/server/audit/audit.ts`) **dentro de la misma transacción**, con una acción del catálogo `src/server/audit/actions.ts`.
6. **Transacciones** para escrituras en varias tablas (`prisma.$transaction`). Correo y llamadas externas **fuera** de la transacción (guardar `Notification` con `emailStatus: PENDING`).
7. **Sin borrado físico** de registros de negocio: anular con `cancelledAt`, `cancelledById`, `cancelReason`. `Decision` es inmutable.
8. **Secretos** solo en `.env` (no se commitea). Mantener `.env.example` actualizado sin valores reales.
9. **Errores**: usar los errores de dominio de `src/server/errors.ts`. Mensajes al usuario en español. No exponer trazas ni revelar si existe un recurso de otro cliente.
10. **Producto vs. clientes.** `src/` es el producto y es neutro: **nunca** importa nada de `tenants/` ni contiene nombres, reglas o textos de un cliente concreto (nada de `if (tenant === 'ende-andina')`). Lo específico de un cliente se expresa como configuración en `tenants/<slug>/tenant.ts`. Si algo no se puede configurar, se propone un parámetro nuevo del producto, no una excepción por cliente.
11. **En `tenants/` no van secretos ni datos personales reales** (listas de usuarios, correos, contraseñas). Solo estructura y parámetros.

## Convenciones

- TypeScript estricto. Sin `any` salvo justificación en comentario.
- **Código, tablas, columnas, variables en inglés. Textos de interfaz en español** (y terminología configurable vía `settings`).
- Módulos en `src/server/modules/<modulo>/`: `service.ts` (lógica), `schemas.ts` (Zod), `state.ts` (estados), `queries.ts` (lecturas), `*.test.ts`.
- Pantallas en `src/app/`: solo UI y Server Actions delgadas que llaman al servicio.
- Fechas: guardar en UTC; mostrar en `tenant.timezone`. Utilidades en `src/lib/dates.ts`.
- Componentes UI: shadcn/ui + Tailwind. Mobile-first, accesible, sencillo para usuarios no técnicos.
- Prisma 7: cliente generado en `src/generated/prisma` (no editar); adaptador `@prisma/adapter-pg`.

## Tests (obligatorios)

- Cada servicio nuevo: tests de **aislamiento** (otro cliente no lee ni escribe) y de **permisos** (según `05-roles-y-permisos.md`).
- Cada máquina de estados: tests de transiciones válidas e inválidas.
- Tests de integración contra la base de datos de prueba (`DATABASE_URL` de test), no mocks de Prisma.
- Un punto del índice no está terminado si sus tests no pasan.

## No hagas sin preguntar

- Añadir dependencias nuevas (justifica la necesidad y alternativas).
- Cambiar el esquema de forma que borre o renombre columnas con datos.
- Introducir microservicios, colas externas, Kubernetes, GraphQL u otro framework.
- Usar servicios propietarios que impidan instalar en la infraestructura del cliente.
- Usar el plugin `organization` de Better Auth (ver D-005).
- Modificar `docs/08-decisiones.md` sin que Kurt lo apruebe.

## Al terminar una tarea

1. `npm run lint && npm run typecheck && npm run test` en verde.
2. Resume: qué cambiaste, por qué, cómo probarlo, y cualquier `TODO(levantamiento)`.
3. Propón el mensaje de commit (formato: `feat(topics): ...`, `fix(authz): ...`, `docs: ...`).
4. Indica si corresponde actualizar `docs/00-indice-avance.md`.
5. Actualiza `docs/ESTADO.md` (máximo 60 líneas; es para compartir con
   alguien que no ve el repositorio): fecha, rama y último commit, si hay
   cambios sin commit, avance real vs. índice, resultado real de lint,
   typecheck y test (si no se pudo ejecutar, dilo y explica por qué),
   decisiones nuevas, TODO(levantamiento) abiertos, bloqueos, preguntas
   para Kurt y siguiente paso. Básate en el código, git y los tests, no
   solo en los documentos. Sin secretos, contenido de `.env` ni datos
   personales. Reescríbelo entero; no acumules historia.
