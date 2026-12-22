# Spec 1.2 — Autenticación con doble factor

| Campo | Valor |
|---|---|
| Punto del índice | 1.2 (6%) |
| Estado | Borrador para revisión de Kurt |
| Depende de | 1.1 (base de datos y paquetes de cliente) |

## 1. Objetivo
Que solo personas autorizadas entren a Decide Digital, con contraseña **y** un código de su celular (doble factor), como exige el TDR. Este punto resuelve **quién eres** (autenticación). **Qué puedes hacer** (autorización) y el aislamiento por cliente se completan en 1.3 y 1.4.

## 2. Historias de usuario
- Como **usuario de ENDE Andina**, quiero entrar con mi correo, mi contraseña y un código de mi celular, para que nadie más pueda entrar con mi cuenta.
- Como **usuario nuevo**, quiero configurar el doble factor la primera vez que entro, escaneando un código QR, y guardar mis códigos de respaldo.
- Como **usuario que perdió el celular**, quiero entrar con un código de respaldo.
- Como **Omicrón**, quiero que nadie pueda registrarse por su cuenta: las cuentas las crea el administrador.

## 3. Reglas de negocio
1. **Sin registro público.** No existe pantalla de registro y el endpoint de alta pública está desactivado. Las cuentas las crea el administrador (pantalla en un punto posterior) o el seed de desarrollo.
2. **Contraseña** de al menos 12 caracteres.
3. **Doble factor obligatorio (TOTP).** Un usuario sin doble factor verificado solo puede ver la pantalla de configuración. No accede a nada más.
4. **Configuración del doble factor:** contraseña → código QR + 10 códigos de respaldo → el usuario ingresa un código de su aplicación → queda activado. Hasta verificar el código, no se considera activado.
5. **Ingreso con doble factor:** contraseña correcta → pantalla de verificación → código TOTP o código de respaldo.
6. **No se recuerda el dispositivo** en v0: el código se pide en cada ingreso.
7. **Sesión:** dura como máximo 12 horas. Botón de cierre de sesión visible.
8. **Protección contra intentos:** límite de intentos activado (Better Auth) y bloqueo temporal tras fallos repetidos del código.
9. **Mensajes genéricos:** ante un fallo de credenciales, "Correo o contraseña incorrectos". Nunca se revela si un correo existe. Un error del servidor (5xx) muestra un mensaje propio de "problema del sistema": ocurre con cualquier correo, así que no revela nada, y no hace creer al usuario que su contraseña está mal.
10. **Usuario sin pertenencia activa a un cliente:** entra, pero ve la pantalla "Sin acceso asignado". No ve datos.

## 4. Datos
- Tablas de Better Auth generadas con su CLI para el adaptador de Prisma: `user` (con `twoFactorEnabled`), `session`, `account`, `verification`, `twoFactor`. Se agregan a `schema.prisma` respetando el estilo del proyecto (snake_case en la base).
- `Membership.userId` pasa a ser **clave foránea** a `user.id`.
- Migración: `auth`.
- **Seed de desarrollo** (solo si `NODE_ENV !== "production"` **y** `SEED_DEV_USERS=true`):
  - un usuario ficticio por rol y por cliente (5 × 2 = 10);
  - correos ficticios del dominio `demo.local` (ej. `gg@ende-andina.demo.local`, `secretaria@demo.demo.local`);
  - contraseña común tomada de `SEED_DEV_PASSWORD`;
  - **sin** doble factor activado, para poder probar la configuración;
  - con su `Membership` en la unidad y rol que correspondan;
  - nunca nombres ni correos reales.

## 5. Estados
No aplica (no hay entidades de negocio con estado en este punto).

## 6. Permisos
No aplica todavía (la autorización por permisos es el punto 1.4). Regla única de este punto: sin sesión **y** doble factor verificado, no se accede a ninguna pantalla interna.

## 7. Pantallas y acciones (interfaz en español, mobile-first, shadcn/ui)

| Ruta | Contenido |
|---|---|
| `/ingresar` | Correo y contraseña. |
| `/ingresar/verificar` | Código de 6 dígitos; enlace "usar código de respaldo". |
| `/configurar-doble-factor` | Paso 1: contraseña. Paso 2: QR + clave manual + 10 códigos de respaldo (con aviso de guardarlos). Paso 3: ingresar un código para activar. |
| `/sin-acceso` | Mensaje: tu cuenta no tiene un rol asignado; contacta al administrador. Botón salir. |
| `/` (inicio, provisional) | "Bienvenido/a, {nombre}" con cliente, unidad y rol de su membresía. Botón salir. |

**Piezas técnicas:**
- `src/server/auth/auth.ts` — configuración de Better Auth (adaptador Prisma usando el cliente de `src/server/db.ts`, email y contraseña, plugin `twoFactor` con `issuer` = nombre visible del producto, `nextCookies`).
- `src/lib/auth-client.ts` — cliente de Better Auth para componentes (plugin `twoFactorClient`).
- `src/app/api/auth/[...all]/route.ts` — rutas de Better Auth.
- `src/server/auth/session.ts` — `requireUser()`: devuelve el usuario si hay sesión válida **y** doble factor activado; si no, redirige a la pantalla que corresponda. (El contexto completo `getContext()` con cliente y permisos llega en 1.3.)
- `src/proxy.ts` (en Next.js 16 reemplaza a `middleware.ts`) — solo redirección rápida si no hay cookie de sesión. **No es la barrera de seguridad**: la comprobación real está en `requireUser()` en el servidor.

## 8. Auditoría y notificaciones
- `AuditEvent` en: ingreso exitoso, ingreso fallido, doble factor activado, cierre de sesión. Como un usuario puede no tener cliente aún, estos eventos usan el `tenantId` de su membresía activa; si no tiene, se registran en el log del servidor (se revisará en 1.5).
- Sin notificaciones por correo en este punto.

## 9. Criterios de aceptación
- [ ] No existe forma de registrarse desde la interfaz ni llamando directamente a la API de alta.
- [ ] Un usuario del seed entra por primera vez → es llevado a configurar el doble factor → escanea el QR con su app → activa → llega al inicio y ve su cliente, unidad y rol.
- [ ] Al salir y volver a entrar, se le pide el código; sin código correcto no pasa.
- [ ] Un código de respaldo permite entrar una vez y luego deja de funcionar.
- [ ] Escribir la URL `/` sin sesión redirige a `/ingresar`.
- [ ] Un usuario con sesión pero sin doble factor activado no puede ver `/` (redirige a configurar).
- [ ] Contraseña incorrecta y correo inexistente muestran el mismo mensaje.
- [ ] `npm run lint` y `npm run typecheck` en verde; `npm run db:reset` deja los 10 usuarios de prueba.

## 10. Fuera de alcance
SSO (OIDC/SAML) · recuperación de contraseña por correo (llega con el adaptador de correo; mientras tanto la restablece el administrador) · pantalla de administración de usuarios · "recordar este dispositivo" · tests automatizados (Vitest y Playwright se configuran en 1.3; los criterios se verifican a mano y se automatizan después).

## 11. Preguntas abiertas
- `TODO(levantamiento)`: política de contraseñas y duración de sesión de ENDE Andina; ¿exigen cierre por inactividad más corto?
- ¿Las 12 h de sesión son cómodas para gerentes que entran desde el celular? Validar en la demo.
