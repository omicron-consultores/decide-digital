import "server-only";

import type { Prisma, PrismaClient } from "@/generated/prisma/client";

/**
 * Cliente con el que se escribe la auditoría: el cliente base o el `tx` de una
 * transacción. Regla 5 de CLAUDE.md: en escrituras de negocio se pasa SIEMPRE el
 * `tx` de la misma transacción, para que el evento y el cambio se confirmen juntos.
 */
export type AuditWriter = Prisma.TransactionClient | PrismaClient;

export interface AuditInput {
  tenantId: string;
  /** null = acción del sistema. */
  actorId: string | null;
  /** Verbo en inglés con espacio de nombres, ej. "auth.login_succeeded". */
  action: string;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  /** ip, userAgent, requestId… */
  metadata?: Prisma.InputJsonObject;
}

/**
 * Registra un evento en la bitácora (`audit_events`, solo inserción).
 *
 * Versión mínima del punto 1.2; el módulo completo de auditoría (requestId,
 * consulta de la bitácora) se revisa en el punto 1.5.
 */
export async function recordAudit(db: AuditWriter, input: AuditInput): Promise<void> {
  await db.auditEvent.create({
    data: {
      tenantId: input.tenantId,
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      before: input.before,
      after: input.after,
      metadata: input.metadata ?? {},
    },
  });
}
