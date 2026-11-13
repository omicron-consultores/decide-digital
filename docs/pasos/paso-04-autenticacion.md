# Paso 04 — Autenticación con Better Auth y doble factor

**Punto del índice:** 1.2 (6%) · **Tiempo estimado:** 3–5 h · **Rama:** `feat/1-2-autenticacion` · **Spec:** `docs/specs/1-2-autenticacion.md`

## Qué vas a aprender

### Sesión y cookie
Cuando entras, el servidor crea una **sesión** (un registro en la tabla `session`) y le manda al navegador una **cookie** con su identificador. En cada petición, el servidor lee la cookie, busca la sesión y sabe quién eres. La cookie es `httpOnly`: el JavaScript de la página no puede leerla, lo que protege contra robo por scripts maliciosos.

### Doble factor TOTP
**TOTP** (*Time-based One-Time Password*) es el código de 6 dígitos que cambia cada 30 segundos en apps como Google Authenticator o Microsoft Authenticator.
1. Al configurarlo, el servidor genera un **secreto** y te lo muestra como QR.
2. Tu app guarda el secreto. Servidor y app calculan el mismo código a partir del secreto y la hora.
3. Al entrar, escribes el código y el servidor comprueba que coincide.

Nadie sin tu celular puede generar el código, aunque tenga tu contraseña. Los **códigos de respaldo** son la salida de emergencia si pierdes el celular: cada uno sirve una vez.

### `proxy.ts` no es seguridad
En Next.js 16, `middleware.ts` se llama `proxy.ts`. Lo usamos solo para una **redirección rápida** a `/ingresar` si no hay cookie. La verdadera comprobación ocurre en el servidor (`requireUser()`), en cada página y acción. Regla: **nunca confiar solo en el proxy**.

---

## 1. Preparación (fuera de Claude Code)

1. **App de autenticación en tu celular.** Instala Google Authenticator o Microsoft Authenticator. Es lo único externo que necesitas en este punto.
2. **Variables nuevas en `.env`** (y en `.env.example` sin valores reales):

```bash
SEED_DEV_USERS="true"
SEED_DEV_PASSWORD="una-contraseña-de-prueba-de-12+"
```

3. Rama nueva desde `main` actualizado:

```bash
git checkout main && git pull
git checkout -b feat/1-2-autenticacion
docker compose up -d
```

## 2. Pedido a Claude Code (sesión nueva, pestaña Code)

> Lee `CLAUDE.md` y `docs/specs/1-2-autenticacion.md` completa. Tarea: implementar el punto 1.2 según esa spec.
>
> Restricciones:
> - Better Auth con el adaptador de Prisma, usando el cliente de `src/server/db.ts` (Prisma 7, cliente generado en `src/generated/prisma`). Consulta la documentación oficial de Better Auth de la versión que instales (CLI, adaptador Prisma, plugin `twoFactor`, integración con Next.js App Router y `nextCookies`). No asumas APIs de versiones anteriores.
> - Next.js 16: usa `src/proxy.ts`, no `middleware.ts`. Consulta `node_modules/next/dist/docs/` como indica `AGENTS.md`.
> - Genera las tablas de Better Auth en `schema.prisma` con su CLI y adáptalas al estilo del proyecto (snake_case con `@@map`/`@map`). Convierte `Membership.userId` en clave foránea a `user`. Migración `auth`.
> - Desactiva el registro público. Contraseña mínima 12. Sesión máxima 12 h. Límite de intentos activado.
> - Inicializa shadcn/ui y usa solo los componentes necesarios (button, input, label, card, alert). Para el QR, propón una librería pequeña y espera mi aprobación antes de instalarla.
> - Seed de usuarios de desarrollo según la sección 4 de la spec (solo con `SEED_DEV_USERS=true` y fuera de producción; correos `@*.demo.local`; sin datos reales).
> - Dependencias permitidas: `better-auth`, la librería de QR que yo apruebe y lo que requiera shadcn/ui. Nada más sin preguntar.
>
> Antes de tocar archivos, muéstrame el plan y espera mi aprobación. Al terminar: lint, typecheck, `npm run db:reset` lo ejecuto yo; dame la lista de verificación manual de la sección 9 de la spec para que la recorra.

## 3. Qué revisar en lo que genere

- [ ] `src/server/auth/auth.ts`: `disableSignUp` (o equivalente) activo; `twoFactor` con `issuer`; plugin `nextCookies` al final de la lista.
- [ ] `BETTER_AUTH_SECRET` se lee de `.env`; no hay secretos escritos en el código.
- [ ] La migración `auth` crea `user`, `session`, `account`, `verification`, `two_factor` y la clave foránea `memberships.user_id → user.id`. **Ábrela.**
- [ ] `requireUser()` comprueba sesión **y** `twoFactorEnabled`, y se usa en el layout de las páginas internas.
- [ ] `proxy.ts` solo mira si existe la cookie; no decide permisos.
- [ ] El seed no crea usuarios si `SEED_DEV_USERS` no es `"true"`.
- [ ] Ningún texto de interfaz en inglés.

## 4. Verificación manual (criterios de la spec)

1. `npm run db:reset` → luego `npm run dev`.
2. Entra con `gg@ende-andina.demo.local` y la contraseña de `SEED_DEV_PASSWORD` → debe llevarte a configurar el doble factor.
3. Escanea el QR, **guarda los códigos de respaldo**, ingresa el código → llegas al inicio y ves "ENDE Andina · Gerencia General · Gerencia General".
4. Sal, vuelve a entrar → te pide el código → entra.
5. Sal, entra usando un código de respaldo → entra. Repite con el mismo código → debe fallar.
6. En una ventana privada, abre `http://localhost:3000/` → te manda a `/ingresar`.
7. Prueba un correo inexistente y una contraseña incorrecta → mismo mensaje en ambos casos.
8. Intenta registrar una cuenta llamando a la API (pídele a Claude Code el comando `curl` exacto) → debe ser rechazado.

## ✅ Criterio de hecho (1.2)

Los 8 puntos de la verificación pasan, lint y typecheck en verde, PR fusionado a `main`.

**1.2 → avance 21%.** Siguiente: punto 1.3 (contexto de cliente, aislamiento de datos y configuración de Vitest).
