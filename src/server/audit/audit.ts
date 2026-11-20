import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/server/context";

import type { AuditAction } from "./actions";
import { recordAudit, type AuditWriter } from "./record-audit";

export type { AuditAction } from "./actions";
export type { AuditWriter } from "./record-audit";

/** Lo que `audit()` toma del contexto de petición. */
export type AuditContext = Pick<Ctx, "tenantId" | "userId" | "requestId">;

export interface AuditEntry {
  action: AuditAction;
  entityType: string;
  entityId: string;
  /** Estado anterior (sin claves sensibles: se eliminan solas). */
  before?: Prisma.InputJsonValue;
  /** Estado nuevo. */
  after?: Prisma.InputJsonValue;
}

/**
 * Registra un evento de negocio en la bitácora (spec 1.5, regla 1).
 *
 * Se llama DENTRO de la transacción del cambio, con su `tx`:
 *
 * ```ts
 * await tenantDb(ctx).$transaction(async (tx) => {
 *   const topic = await tx.topic.update(…);
 *   await audit(tx, ctx, { action: "topic.submit", entityType: "Topic", entityId: topic.id, before, after: topic });
 * });
 * ```
 *
 * Si el cambio falla, no queda evento; si el evento falla, no queda el cambio.
 * Completa solo `tenantId`, `actorId` y `metadata.requestId` desde el contexto.
 */
export async function audit(tx: AuditWriter, ctx: AuditContext, entry: AuditEntry): Promise<void> {
  await recordAudit(tx, {
    tenantId: ctx.tenantId,
    actorId: ctx.userId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    before: entry.before,
    after: entry.after,
    metadata: { requestId: ctx.requestId },
  });
}
