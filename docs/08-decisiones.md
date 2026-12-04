# 08 — Registro de decisiones

Cada decisión de arquitectura o producto se registra aquí (formato ADR simplificado). Una decisión solo se cambia con una entrada nueva que la reemplace; no se borra la anterior.

Estados: **Vigente** · **Propuesta** (a confirmar) · **Reemplazada**.

---

### D-001 — Nombre del producto y de la implementación · Propuesta
- **Decisión:** el software base se llama **Decide Digital**. El primer cliente es la **implementación ENDE Andina** (dentro del grupo ENDE, "ENDE Decide Digital").
- **Por qué:** separar el producto (de Omicrón, revendible) de la marca del cliente.
- **Consecuencia:** el repositorio se llama `decide-digital` y el código usa el prefijo neutro `decide`, para que un cambio de nombre no exija refactorizar.
- **Pendiente:** confirmación de Gastón.

### D-002 — Monolito modular en Next.js · Vigente
- **Decisión:** una sola aplicación Next.js (UI + servidor), dividida en módulos de dominio.
- **Alternativas descartadas:** backend separado (NestJS, Java, .NET), microservicios, Kubernetes.
- **Por qué:** una persona con IA, plazo corto, sin necesidad demostrada de separar.
- **Revisar si:** varios equipos trabajan en paralelo o aparecen cargas que lo justifiquen.

### D-003 — PostgreSQL + Prisma 7 · Vigente
- **Decisión:** PostgreSQL como única base de datos; Prisma como ORM.
- **Por qué:** estándar, portable a infraestructura del cliente, Kurt ya conoce Prisma.
- **Nota:** Prisma 7 exige adaptador de driver (`@prisma/adapter-pg`), salida del cliente generado explícita y carga explícita de variables de entorno.

### D-004 — Multi-cliente con `tenantId`; una instancia por cliente en producción · Vigente (producción: Propuesta)
- **Decisión:** todas las tablas de negocio llevan `tenantId` y el acceso pasa por `tenantDb(ctx)`. En producción, cada cliente tendrá su propia instancia (app + base + archivos).
- **Por qué:** el mismo código sirve para una instalación compartida o dedicada. Las entidades públicas suelen exigir instancia propia.
- **Pendiente:** confirmar con Gastón (punto 2 de la nota del TDR).

### D-005 — Better Auth para identidad, sin su plugin de organizaciones · Vigente
- **Decisión:** Better Auth gestiona usuarios, sesiones, contraseñas y 2FA (TOTP). La pertenencia a clientes, unidades y roles la gestiona nuestro modelo (`Membership`, `Role`), no el plugin `organization`.
- **Por qué:** nuestro modelo de unidades jerárquicas, instancias decisoras y alcance de roles es propio del dominio. Duplicarlo en el plugin generaría dos fuentes de verdad.
- **Futuro:** SSO con el plugin `sso` (OIDC / SAML 2.0) cuando un cliente lo exija.

### D-006 — Autorización en servidor con catálogo de permisos · Vigente
- **Decisión:** catálogo de permisos definido en código; roles por cliente en base de datos; función única `can()` / `assertCan()`.
- **Por qué:** el catálogo cambia con el código (versionado); la asignación a roles varía por cliente (configuración).

### D-007 — Auditoría de solo inserción y sin borrado de negocio · Vigente
- **Decisión:** toda escritura de negocio registra un `AuditEvent` en la misma transacción. Los registros de negocio se anulan, no se borran. Las decisiones son inmutables.
- **Por qué:** control gubernamental posterior (Ley 1178, Contraloría) y trazabilidad, que es el valor central del producto.

### D-008 — Adaptadores para almacenamiento, correo e IA · Vigente
- **Decisión:** interfaces propias con implementaciones intercambiables por variable de entorno.
- **Por qué:** cada cliente puede imponer su almacenamiento, su correo y su proveedor de IA.

### D-009 — Idioma del código y de la interfaz · Vigente
- **Decisión:** código, tablas y columnas en inglés; interfaz en español; terminología configurable por cliente.

### D-010 — Staging en Vercel + Supabase con datos ficticios · Reemplazada por D-016
- **Decisión:** el ambiente de pruebas publicado usa Vercel (app) y Supabase (PostgreSQL + Storage compatible con S3), solo con datos ficticios.
- **Por qué:** cero operación de servidores, despliegue automático en cada push, Kurt ya conoce ambos.
- **Límite:** no representa producción. La portabilidad se prueba aparte con la imagen Docker (F4.3).
- **Alternativa:** un VPS con Docker (más parecido a producción, más trabajo de operación).

### D-011 — Tests obligatorios de aislamiento y permisos · Vigente
- **Decisión:** ningún módulo se considera terminado sin tests de aislamiento entre clientes y de su matriz de permisos.

### D-012 — npm y Node.js 24 LTS · Vigente
- **Decisión:** npm como gestor de paquetes (menos herramientas nuevas); Node.js 24 LTS.

### D-013 — Correo fuera de la transacción · Vigente
- **Decisión:** la notificación se guarda con estado `PENDING` dentro de la transacción; el envío ocurre después y es reintentable.
- **Por qué:** una caída del servidor de correo no debe impedir registrar una decisión.

---
### D-014 — Monorepo ligero: producto + carpeta `tenants/` · Vigente
- **Decisión:** un solo repositorio `decide-digital` con el producto en `src/` y una carpeta por implementación en `tenants/<slug>/` (configuración, documentación del cliente y, más adelante, plantillas de despliegue). Sin herramientas de monorepo (npm workspaces, Turborepo) por ahora.
- **Por qué:** una sola aplicación y un solo desarrollador. Separar producto e implementación por carpetas da la misma claridad que varios paquetes, sin el costo de configurar y construir paquetes.
- **Regla clave:** `src/` nunca importa de `tenants/`. El producto no sabe que existe ENDE Andina.
- **Revisar si:** (a) aparece una segunda aplicación (por ejemplo un worker separado) → npm workspaces; (b) llegan clientes cuya configuración no debe ser visible para otros, o hay que entregar el código en depósito (escrow) a un cliente → mover cada `tenants/<slug>` a un repositorio privado propio que consuma versiones publicadas del producto.

### D-015 — Eventos de auditoría sin cliente van al log del servidor · Vigente
- **Decisión:** los eventos que no se pueden asociar a un cliente (ingreso fallido con un correo inexistente, usuario sin membresía activa) no se guardan en `audit_events`. Se escriben como log estructurado del servidor (una línea JSON con `type: "audit"`, la acción, el usuario si se conoce, la IP y el user-agent).
- **Por qué:** `audit_events` exige `tenantId`, y todo acceso a ella pasa por el aislamiento por cliente (D-004). Un cliente "sistema" o un `tenantId` nulo abriría una excepción a ese aislamiento y mezclaría en la bitácora de negocio eventos que ningún cliente es dueño de ver.
- **Consecuencia:** la retención y la consulta de esos eventos dependen del alojamiento (logs de la plataforma en staging, sistema de logs del cliente en producción). Se debe acordar con cada cliente al definir la infraestructura (P-01).
- **Revisar si:** un cliente o la Contraloría exige que los intentos de ingreso fallidos consten en la misma bitácora. En ese caso, una tabla propia de eventos de seguridad, también de solo inserción.

### D-016 — Staging en Netlify Free vía GitHub Actions + PostgreSQL de Supabase Free · Vigente
- **Decisión:** CI en GitHub Actions en cada push y PR (lint, typecheck y tests contra un PostgreSQL 17 de servicio). Staging publicado en Netlify Free **desde GitHub Actions con Netlify CLI**, sin conectar el repositorio (que sigue **privado**), en una cuenta de Netlify separada para Decide Digital. Base de staging: solo el PostgreSQL de Supabase Free (us-east-2, Data API desactivada); la app usa el Transaction pooler y las migraciones el Session pooler. Despliegue **a pedido** (botón) y al crear una etiqueta `v*`, no en cada push. Solo datos ficticios.
- **Por qué:** Vercel Free y Netlify Free/Personal no conectan repositorios privados de organizaciones de GitHub. Netlify Free funciona con créditos (15 por despliegue a producción, 300 al mes) y al agotarse pausa todos los proyectos de la cuenta. Se decidió no pagar servicios.
- **Límites:** unos 20 despliegues al mes. Supabase pausa el proyecto tras ~7 días sin uso (se reanuda a mano). No representa producción: la portabilidad se prueba con la imagen Docker (F4.3).
- **Alternativas:** plan Pro de Netlify o Vercel (~USD 20/mes), o un VPS con Docker.
- **Reemplaza a:** D-010.

## Pendientes (requieren información o decisión externa)

| # | Pendiente | Quién decide | Afecta a |
|---|---|---|---|
| P-01 | Alojamiento de producción de ENDE Andina | ENDE Andina / Gastón | F4.3, despliegue |
| P-02 | ¿SSO obligatorio? ¿Con qué sistema? | TI de ENDE Andina | Autenticación |
| P-03 | Proveedor de IA autorizado y política de datos | ENDE Andina | Capa de IA |
| P-04 | Correo institucional para notificaciones | TI de ENDE Andina | Adaptador de correo |
| P-05 | Quién valida el cierre de compromisos | Gerencia General ENDE Andina | `closureValidator` |
| P-06 | Quién registra decisiones | Gerencia General ENDE Andina | Matriz de permisos |
| P-07 | Duración del ciclo de resultados clave | Gerencia General ENDE Andina | `Cycle` |
| P-08 | Nombre definitivo del producto | Gastón | D-001 |
| P-09 | Una instancia por empresa del grupo | Gastón | D-004 |
