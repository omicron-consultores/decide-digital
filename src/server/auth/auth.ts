import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { createAuthMiddleware, getSessionFromCtx, isAPIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";

import { prisma } from "@/server/db";

import { recordAuthEvent } from "./audit";

/** Duración máxima de la sesión (spec 1.2, regla 7). */
const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;

/** Nombre que ve el usuario en su app de autenticación (Google/Microsoft Authenticator). */
const PRODUCT_DISPLAY_NAME = "Decide Digital";

const VERIFY_PATHS = new Set(["/two-factor/verify-totp", "/two-factor/verify-backup-code"]);

/**
 * Configuración de Better Auth (identidad, sesiones y doble factor). D-005.
 *
 * El secreto (`BETTER_AUTH_SECRET`) y la URL base (`BETTER_AUTH_URL`) los lee
 * Better Auth directamente del entorno: no se escriben aquí.
 */
export const auth = betterAuth({
  appName: PRODUCT_DISPLAY_NAME,

  // Adaptador Prisma con el cliente único del proyecto. Better Auth accede por el
  // nombre del modelo (`prisma.user`, `prisma.twoFactor`…); los nombres de tabla
  // en snake_case los resuelve el @@map de schema.prisma.
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    // Sin registro público: las cuentas las crea el administrador o el seed.
    // Esto también rechaza POST /api/auth/sign-up/email.
    disableSignUp: true,
    minPasswordLength: 12,
  },

  session: {
    expiresIn: SESSION_MAX_AGE_SECONDS,
    // Sin renovación automática: la sesión dura como MÁXIMO 12 h desde el ingreso
    // (con renovación, cada visita alargaría la sesión indefinidamente).
    disableSessionRefresh: true,
  },

  rateLimit: {
    // Por defecto Better Auth solo lo activa en producción; lo queremos siempre
    // para poder probarlo en desarrollo.
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
    },
    // TODO: con varias instancias de la app, pasar a storage "database" (requiere
    // la tabla rateLimit). En memoria cada instancia lleva su propia cuenta.
    storage: "memory",
  },

  telemetry: { enabled: false },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/sign-out") return;
      const session = await getSessionFromCtx(ctx);
      if (session) {
        await recordAuthEvent({
          action: "auth.logout",
          userId: session.user.id,
          headers: ctx.headers,
        });
      }
    }),

    // Este hook global corre ANTES que el hook del plugin twoFactor.
    after: createAuthMiddleware(async (ctx) => {
      const failed = isAPIError(ctx.context.returned);

      if (ctx.path === "/sign-in/email") {
        if (failed) {
          const email = typeof ctx.body?.email === "string" ? ctx.body.email.toLowerCase() : null;
          const user = email ? await ctx.context.internalAdapter.findUserByEmail(email) : null;
          await recordAuthEvent({
            action: "auth.login_failed",
            userId: user?.user.id ?? null,
            headers: ctx.headers,
            metadata: { step: "password", email },
          });
          return;
        }
        const newSession = ctx.context.newSession;
        // Con doble factor activo, la contraseña es solo el primer paso: el plugin
        // anula esta sesión y pide el código. El ingreso se audita al verificarlo.
        if (newSession && !newSession.user.twoFactorEnabled) {
          await recordAuthEvent({
            action: "auth.login_succeeded",
            userId: newSession.user.id,
            headers: ctx.headers,
            metadata: { twoFactor: "pending_setup" },
          });
        }
        return;
      }

      if (VERIFY_PATHS.has(ctx.path)) {
        const method = ctx.path.endsWith("backup-code") ? "backup_code" : "totp";
        // Si la petición traía una sesión válida, es la ACTIVACIÓN del doble factor
        // (el usuario ya había entrado con su contraseña). Si no, es el segundo
        // paso del ingreso (cookie temporal de doble factor).
        const isEnrollment = ctx.context.session !== null && ctx.context.session !== undefined;
        if (failed) {
          await recordAuthEvent({
            action: "auth.login_failed",
            userId: ctx.context.session?.user.id ?? (await pendingTwoFactorUserId(ctx)),
            headers: ctx.headers,
            metadata: { step: isEnrollment ? "two_factor_setup" : "two_factor", method },
          });
          return;
        }
        const userId = ctx.context.newSession?.user.id ?? ctx.context.session?.user.id ?? null;
        await recordAuthEvent({
          action: isEnrollment ? "auth.two_factor_enabled" : "auth.login_succeeded",
          userId,
          headers: ctx.headers,
          metadata: { method },
        });
      }
    }),
  },

  plugins: [
    twoFactor({
      issuer: PRODUCT_DISPLAY_NAME,
      // Paso 3 de la configuración: no se activa hasta verificar un código.
      skipVerificationOnEnable: false,
      backupCodeOptions: { amount: 10 },
      // Bloqueo temporal tras códigos fallidos en el ingreso (TOTP y respaldo
      // comparten el contador). Valores por defecto de Better Auth, explícitos.
      // TODO(levantamiento): confirmar umbral y duración con ENDE Andina.
      accountLockout: { enabled: true, maxFailedAttempts: 10, durationSeconds: 15 * 60 },
    }),
    // Debe ir AL FINAL: permite que las Server Actions fijen las cookies de sesión.
    nextCookies(),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;

type AuthHookContext = Parameters<Parameters<typeof createAuthMiddleware>[0]>[0];

/**
 * Usuario de un ingreso a medias (contraseña correcta, código pendiente).
 * Better Auth lo guarda en la cookie firmada temporal "two_factor" (nombre interno
 * del plugin, 1.7) → tabla verifications. Solo se usa para auditar códigos fallidos.
 */
async function pendingTwoFactorUserId(ctx: AuthHookContext): Promise<string | null> {
  try {
    const cookie = ctx.context.createAuthCookie("two_factor");
    const identifier = await ctx.getSignedCookie(cookie.name, ctx.context.secret);
    if (!identifier) return null;
    const verification = await ctx.context.internalAdapter.findVerificationValue(identifier);
    return verification?.value ?? null;
  } catch {
    return null;
  }
}
