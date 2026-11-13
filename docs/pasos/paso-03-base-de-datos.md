# Paso 03 — Base de datos: Prisma 7, esquema núcleo y datos iniciales

**Punto del índice:** 1.1 (5%) · **Tiempo estimado:** 2–4 h · **Rama:** `feat/1-1-base-de-datos`

## Qué vas a aprender

- **Prisma 7** y sus cambios respecto a versiones que quizás usaste antes.
- **Migraciones:** cada cambio de estructura de la base queda como un archivo SQL versionado en `prisma/migrations/`. Así producción, staging y tu PC tienen exactamente la misma estructura.
- **Seed:** script que carga datos iniciales (clientes, unidades, roles).
- **Paquete de cliente:** la configuración de ENDE Andina como código versionado.

### Lo que cambia en Prisma 7 (importante si usaste Prisma 5/6)

| Antes | Prisma 7 |
|---|---|
| El cliente se generaba en `node_modules` | Se genera en una carpeta del proyecto (`src/generated/prisma`) y se importa desde ahí |
| Conexión interna en Rust | Necesita un **adaptador de driver**: `@prisma/adapter-pg` para PostgreSQL |
| Leía `.env` solo | Hay que cargar las variables explícitamente (`dotenv`) |
| `migrate dev` generaba el cliente | Hay que ejecutar `npx prisma generate` aparte |
| `migrate dev` ejecutaba el seed | El seed se ejecuta explícitamente: `npx prisma db seed` |
| Configuración en `package.json` | Archivo `prisma.config.ts` en la raíz |

---

## 1. Rama de trabajo

```bash
git checkout -b feat/1-1-base-de-datos
docker compose up -d
```

## 2. Pedido a Claude Code

Abre `claude` en la raíz y usa **modo plan** primero. Copia este pedido:

> Lee `CLAUDE.md`, `docs/04-modelo-de-datos.md`, `docs/05-roles-y-permisos.md`, `docs/07-variabilidad.md` y `tenants/ende-andina/README.md`.
>
> Tarea: punto 1.1 del índice. Configura Prisma 7 con PostgreSQL siguiendo la documentación oficial de la versión que instales:
> 1. Instala `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `dotenv` y `tsx` (dev). Inicializa con salida del cliente en `src/generated/prisma` y `prisma.config.ts` en la raíz que cargue `.env` y defina el seed `tsx prisma/seed.ts`.
> 2. Crea `src/server/db.ts` con un único PrismaClient (patrón singleton para el hot-reload de Next.js) usando `PrismaPg` con `DATABASE_URL`.
> 3. En `schema.prisma` crea **solo** estos modelos de `04-modelo-de-datos.md`: `Tenant`, `TenantSetting`, `TenantCounter`, `OrgUnit`, `Role`, `RolePermission`, `Membership`, `AuditEvent`. `Membership.userId` queda como `String` sin relación por ahora (la tabla de usuarios la crea Better Auth en el punto 1.2). Usa UUID como id, `@@map` a nombres de tabla en snake_case plural, índices por `tenantId`, enums para `kind` y `scope`.
> 4. Crea el catálogo de permisos en `src/server/authz/permissions.ts` (lista de `05-roles-y-permisos.md`) como constante tipada.
> 5. Crea `tenants/demo/tenant.ts` y `tenants/ende-andina/tenant.ts` (paquetes de cliente: tenant, unidades, roles plantilla con sus permisos según la matriz v0, y `TenantSetting` de `07-variabilidad.md`), y `prisma/seed.ts` que los ejecute de forma idempotente (se puede correr varias veces sin duplicar).
> 6. Ejecuta la migración inicial (`init_core`), `prisma generate` y el seed.
> 7. Agrega un script `db:reset` que borre y recree la base de desarrollo con seed.
>
> No crees todavía modelos de temas, reuniones, decisiones ni compromisos. Explícame el plan antes de ejecutar y, al terminar, qué revisar.

## 3. Qué revisar en lo que genere (aprende leyendo)

- [ ] `prisma.config.ts` existe en la raíz y carga `dotenv/config`.
- [ ] `src/server/db.ts` usa `PrismaPg` y un solo cliente reutilizado.
- [ ] Cada modelo de negocio tiene `tenantId` y `@@index([tenantId, ...])`.
- [ ] `AuditEvent` no tiene `updatedAt` (es de solo inserción).
- [ ] Hay un archivo SQL en `prisma/migrations/<fecha>_init_core/`: **ábrelo** y lee qué tablas crea. Es la "verdad" de la estructura.
- [ ] El seed es idempotente (usa `upsert`).
- [ ] Los roles de ENDE Andina tienen exactamente los permisos de la matriz v0.

## 4. Verificación

```bash
npx prisma studio      # abre un visor web de la base de datos
```

En Prisma Studio deberías ver 2 clientes (`demo`, `ende-andina`), sus unidades, roles y permisos.

Ejecuta el seed otra vez: `npx prisma db seed`. No debe duplicar nada.

## ✅ Criterio de hecho (1.1)

- [ ] `npx prisma migrate dev` sin errores.
- [ ] El seed crea 2 clientes con sus unidades, roles y parámetros.
- [ ] Ejecutar el seed dos veces no duplica registros.
- [ ] `npm run typecheck` sin errores.
- [ ] PR abierto y fusionado a `main`.

**1.1 → avance 15%.** Siguiente: spec y paso del punto 1.2 (autenticación con Better Auth y 2FA), que prepararé cuando llegues aquí.
