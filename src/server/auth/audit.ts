import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { recordAudit } from "@/server/audit/record-audit";
import { prisma } from "@/server/db";

import { getActiveMembership } from "./membership";

export type AuthAuditAction =
  | "auth.login_succeeded"
  | "auth.login_failed"
  | "auth.two_factor_enabled"
  | "auth.logout";

interface AuthAuditInput {
  action: AuthAuditAction;
  /** null si el usuario no se pudo identificar (ej. correo inexistente). */
  userId: string | null;
  headers?: Headers | null;
  metadata?: Prisma.InputJsonObject;
}

/**
 * Registra un evento de autenticación (spec 1.2, sección 8).
 *
 * `audit_events` exige `tenantId`, pero en el ingreso todavía no hay cliente:
 * se usa el de la membresía activa del usuario. Si no tiene (o no se le pudo
 * identificar), el evento va al log del servidor. TODO(1.5): revisar dónde
 * quedan los eventos sin cliente.
 *
 * Nunca lanza: un fallo al auditar no debe impedir que alguien entre o salga,
 * pero se reporta en el log.
 */
export async function recordAuthEvent(input: AuthAuditInput): Promise<void> {
  const metadata: Prisma.InputJsonObject = {
    ...input.metadata,
    ip: clientIp(input.headers),
    userAgent: input.headers?.get("user-agent") ?? null,
  };

  try {
    const membership = input.userId ? await getActiveMembership(input.userId) : null;
    if (membership) {
      await recordAudit(prisma, {
        tenantId: membership.tenant.id,
        actorId: input.userId,
        action: input.action,
        entityType: "User",
        entityId: input.userId ?? "unknown",
        metadata,
      });
      return;
    }
    console.info(
      JSON.stringify({ type: "audit", action: input.action, userId: input.userId, ...metadata }),
    );
  } catch (error) {
    console.error("No se pudo registrar el evento de autenticación", input.action, error);
  }
}

function clientIp(headers: Headers | null | undefined): string | null {
  const forwarded = headers?.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? null;
  return headers?.get("x-real-ip") ?? null;
}
