# 06 — Arquitectura

## Visión general

Un **monolito modular**: una sola aplicación Next.js que contiene la interfaz y el servidor. Dentro, el código está separado por módulos de dominio con reglas estrictas sobre quién puede llamar a quién. No hay microservicios.

```mermaid
flowchart LR
    U[Usuario<br/>navegador / celular] --> UI[Interfaz<br/>React · src/app]
    UI -->|Server Actions| SVC[Servicios de dominio<br/>src/server/modules]
    SVC --> AUTHZ[Autorización<br/>src/server/authz]
    SVC --> DB[(PostgreSQL<br/>vía Prisma, filtrado por cliente)]
    SVC --> AUD[Auditoría]
    SVC --> ST[Adaptador almacenamiento<br/>S3 / SeaweedFS]
    SVC --> ML[Adaptador correo<br/>SMTP / Mailpit]
    JOB[Job diario de alertas] --> SVC
    AUTH[Better Auth<br/>identidad + 2FA] --> DB
    UI --> AUTH
```

## Stack

| Pieza | Tecnología | Nota |
|---|---|---|
| Lenguaje | TypeScript (modo estricto) | |
| App | Next.js 16 (App Router) | Versión estable vigente al iniciar |
| UI | Tailwind CSS + shadcn/ui | Interfaz en español, mobile-first |
| Base de datos | PostgreSQL 17 | Docker en desarrollo |
| ORM | Prisma 7 | Requiere adaptador `@prisma/adapter-pg`; cliente generado en `src/generated/prisma` |
| Identidad | Better Auth + plugin `twoFactor` | SSO (plugin `sso`, OIDC/SAML) cuando un cliente lo exija |
| Validación | Zod | Mismo esquema en formulario y servidor |
| Archivos | API S3 (`@aws-sdk/client-s3`) | SeaweedFS en desarrollo (MinIO ya no se mantiene) |
| Correo | Nodemailer (SMTP) | Mailpit en desarrollo |
| Tests | Vitest (unidad / integración), Playwright (E2E) | |
| Gestor de paquetes | npm | |
| Runtime | Node.js 24 LTS | |

## Estructura de carpetas

```
decide-digital/
├── CLAUDE.md                  # reglas para agentes de IA
├── docs/                      # este plano
├── compose.yml                # Postgres, SeaweedFS, Mailpit (desarrollo)
├── tenants/                   # IMPLEMENTACIONES: una carpeta por cliente (configuración, no código de producto)
│   ├── demo/
│   │   └── tenant.ts          # paquete de cliente de demostración
│   └── ende-andina/
│       ├── README.md          # implementación ENDE Andina: hipótesis, pendientes, decisiones del cliente
│       ├── tenant.ts          # estructura, instancias, roles, catálogos, parámetros, terminología
│       └── deploy/            # (después de la firma) plantillas de despliegue SIN secretos
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts                # ejecuta los paquetes de tenants/*
├── src/                       # PRODUCTO: Decide Digital (nunca importa nada de tenants/)
│   ├── app/                   # rutas y pantallas (solo UI + llamadas a acciones)
│   │   ├── (auth)/            # login, 2FA
│   │   ├── (app)/             # pantallas autenticadas
│   │   │   ├── temas/
│   │   │   ├── reuniones/
│   │   │   ├── compromisos/
│   │   │   ├── tablero/
│   │   │   └── admin/
│   │   └── api/               # rutas HTTP (auth, jobs, descargas)
│   ├── components/            # componentes de UI reutilizables
│   ├── server/                # TODO lo que corre solo en servidor
│   │   ├── db.ts              # cliente Prisma base (no usar directo en módulos)
│   │   ├── tenant-db.ts       # cliente Prisma filtrado por cliente
│   │   ├── context.ts         # getContext(): usuario, cliente, membresía
│   │   ├── auth/              # configuración de Better Auth
│   │   ├── authz/             # catálogo de permisos, can(), assertCan()
│   │   ├── audit/             # audit(tx, ctx, …), catálogo de acciones, listAuditEvents
│   │   ├── errors.ts          # errores de dominio (Forbidden, NotFound, InvalidTransition…)
│   │   ├── adapters/
│   │   │   ├── storage/       # interface StorageAdapter + implementación S3
│   │   │   └── mail/          # interface MailAdapter + SMTP + consola
│   │   ├── jobs/              # alertas diarias
│   │   └── modules/
│   │       ├── topics/        # service.ts · schemas.ts · state.ts · queries.ts · *.test.ts
│   │       ├── documents/
│   │       ├── meetings/
│   │       ├── decisions/
│   │       ├── commitments/
│   │       ├── key-results/
│   │       ├── notifications/
│   │       ├── settings/      # parámetros y terminología
│   │       └── admin/
│   ├── lib/                   # utilidades puras (fechas, formato, semáforo)
│   └── generated/prisma/      # cliente generado (no se edita)
└── tests/
    ├── e2e/                   # Playwright
    └── helpers/               # fábricas de datos, contexto de prueba
```

## Patrones obligatorios

### 1. Flujo de una acción

```
Pantalla (src/app) → Server Action → servicio del módulo → (autoriza · valida · transacción · audita) → respuesta
```

- Las pantallas y las Server Actions **nunca** usan Prisma directamente.
- La Server Action obtiene el contexto con `getContext()` y llama al servicio.
- El servicio hace, en este orden: `assertCan` → validación Zod → reglas de negocio y transición de estado → escritura en transacción → `audit(tx, ctx, …)` dentro de la misma transacción → efectos secundarios (notificaciones/correo) **después** de confirmar.

### 2. Contexto de petición

```ts
type Ctx = {
  userId: string;
  tenantId: string;
  membership: { roleKey: string; scope: 'OWN_UNIT' | 'ALL_UNITS'; orgUnitId: string; permissions: Set<string> };
  requestId: string;
};
```

`getContext()` lee la sesión de Better Auth, exige 2FA completado y carga la membresía activa. Sin membresía activa en el cliente: no hay acceso.

### 3. Aislamiento por cliente

`tenantDb(ctx)` devuelve un cliente Prisma **extendido** (`$extends`) que añade `tenantId` automáticamente en lecturas, actualizaciones y creaciones de los modelos de negocio. Además:
- los servicios usan `findFirst({ where: { id, ... } })`, nunca `findUnique` por id solo;
- cada módulo tiene **tests de aislamiento** que intentan leer y escribir datos de otro cliente;
- más adelante se puede añadir Row Level Security de PostgreSQL como segunda barrera (no en v0).

### 4. Transacciones y efectos secundarios

Las escrituras que tocan varias tablas van en `prisma.$transaction`. El correo y otras llamadas externas **nunca** dentro de la transacción: primero se guarda la `Notification` con `emailStatus = PENDING`, y el envío ocurre después (y se puede reintentar).

### 5. Adaptadores

```ts
interface StorageAdapter { put(key, body, mime): Promise<void>; getSignedUrl(key, ttlSec): Promise<string>; }
interface MailAdapter { send(msg: { to; subject; html; text }): Promise<void>; }
```

Se elige la implementación por variable de entorno. Cambiar de SeaweedFS a otro S3, o de Mailpit a SMTP institucional, no toca los módulos.

### 6. Errores

Errores de dominio tipados (`ForbiddenError`, `NotFoundError`, `InvalidTransitionError`, `ValidationError`). La UI muestra mensajes en español; nunca se devuelven trazas al navegador. "No encontrado" y "sin permiso" responden igual hacia afuera cuando el recurso es de otro cliente, para no revelar su existencia.

## Ambientes

| Ambiente | Dónde | Base de datos | Archivos | Correo | Datos |
|---|---|---|---|---|---|
| Desarrollo | PC de Kurt | Postgres en Docker | SeaweedFS en Docker | Mailpit (no envía de verdad) | Ficticios |
| Staging | Nube (Netlify vía GitHub Actions + PostgreSQL de Supabase, D-016) | Postgres administrado (Supabase) | Storage S3-compatible (pendiente, 2.2) | Desactivado o sandbox | Ficticios |
| Producción | Infraestructura aprobada por el cliente | La que defina el cliente | La que defina el cliente | SMTP institucional | Reales |

Producción se entrega como **contenedores Docker** (F4.3). Por eso el código no depende de servicios propietarios de ningún proveedor.

## Línea base de seguridad v0

- Contraseñas gestionadas por Better Auth (hash seguro); 2FA obligatorio.
- Sesiones en cookie `httpOnly`, `secure`, `sameSite=lax`.
- Autorización en servidor para toda acción y toda descarga.
- Descargas de archivos con URL firmada de corta duración, tras comprobar permiso.
- Validación Zod de toda entrada; límites de tamaño y tipo de archivo.
- Variables secretas solo en `.env` (nunca en el repositorio); `.env.example` sin valores reales.
- Encabezados de seguridad (CSP, HSTS en producción).
- Auditoría de solo inserción.
- Revisión de dependencias (`npm audit`) antes de cada entrega.
