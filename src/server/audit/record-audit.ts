// Sin `import "server-only"`: lo importa tenant-pack/apply.ts, que corre desde
// el seed (tsx, fuera de Next.js). No toca la base por sí mismo: recibe el cliente.
import type { Prisma } from "@/generated/prisma/client";

import type { AuditAction } from "./actions";
import { stripSensitive } from "./sanitize";

/**
 * Cliente con el que se escribe la auditoría: el `tx` de una transacción (del
 * cliente base o de `tenantDb(ctx)`), o el cliente base fuera de transacción.
 * Tipo estructural: solo se necesita `auditEvent.create`.
 *
 * Regla 5 de CLAUDE.md: en escrituras de negocio se pasa SIEMPRE el `tx` de la
 * misma transacción, para que el evento y el cambio se confirmen juntos.
 */
export interface AuditWriter {
  auditEvent: {
    create(args: { data: Prisma.AuditEventUncheckedCreateInput }): PromiseLike<unknown>;
  };
}

export interface AuditInput {
  tenantId: string;
  /** null = acción del sistema. */
  actorId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  /** ip, userAgent, requestId… */
  metadata?: Prisma.InputJsonObject;
}

/**
 * Escritor de bajo nivel de la bitácora (`audit_events`, solo inserción).
 *
 * Es el ÚNICO lugar que hace `auditEvent.create`. Los servicios de negocio usan
 * `audit(tx, ctx, …)` (./audit.ts), que completa cliente, actor y requestId desde
 * el contexto. Lo usan directamente solo las piezas sin `ctx`: auth y el paquete
 * de cliente. Elimina las claves sensibles de `before`/`after` (spec 1.5, regla 5).
 */
export async function recordAudit(db: AuditWriter, input: AuditInput): Promise<void> {
  await db.auditEvent.create({
    data: {
      tenantId: input.tenantId,
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      before: input.before === undefined ? undefined : stripSensitive(input.before),
      after: input.after === undefined ? undefined : stripSensitive(input.after),
      metadata: input.metadata ?? {},
    },
  });
}
