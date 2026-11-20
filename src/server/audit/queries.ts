import "server-only";

import type { AuditEvent, Prisma } from "@/generated/prisma/client";
import { assertCan, type AuthzSubject } from "@/server/authz/can";
import type { Ctx } from "@/server/context";
import { ValidationError } from "@/server/errors";
import { tenantDb } from "@/server/tenant-db";

import { isAuditAction, type AuditAction } from "./actions";

export const AUDIT_PAGE_SIZE_DEFAULT = 50;
export const AUDIT_PAGE_SIZE_MAX = 100;

export interface AuditEventFilters {
  entityType?: string;
  entityId?: string;
  actorId?: string;
  action?: AuditAction;
  /** Desde (inclusive). */
  from?: Date;
  /** Hasta (exclusive). */
  to?: Date;
  /** Página desde 1. */
  page?: number;
  pageSize?: number;
}

export interface AuditEventPage {
  items: AuditEvent[];
  total: number;
  page: number;
  pageSize: number;
}

/**
 * Consulta la bitácora del cliente del contexto (spec 1.5, regla 8).
 *
 * Exige `audit.read`. Ordenada de más reciente a más antigua y paginada. Solo
 * ve eventos de su cliente: el filtro lo pone tenantDb. La pantalla llega en F2.
 */
export async function listAuditEvents(
  ctx: Pick<Ctx, "tenantId"> & AuthzSubject,
  filters: AuditEventFilters = {},
): Promise<AuditEventPage> {
  assertCan(ctx, "audit.read");
  const input = parseFilters(filters);

  const where: Prisma.AuditEventWhereInput = {
    entityType: input.entityType,
    entityId: input.entityId,
    actorId: input.actorId,
    action: input.action,
    createdAt: input.from || input.to ? { gte: input.from, lt: input.to } : undefined,
  };

  const db = tenantDb(ctx);
  const [items, total] = await Promise.all([
    db.auditEvent.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
    }),
    db.auditEvent.count({ where }),
  ]);

  return { items, total, page: input.page, pageSize: input.pageSize };
}

/**
 * Validación de los filtros.
 * TODO(2.1): pasar a Zod (`schemas.ts`) cuando se agregue `zod` como dependencia
 * directa con el primer módulo de negocio (regla 3 de CLAUDE.md).
 */
function parseFilters(filters: AuditEventFilters) {
  const errors: Record<string, string[]> = {};
  const add = (field: string, message: string) => {
    (errors[field] ??= []).push(message);
  };

  const text = (field: keyof AuditEventFilters, value: unknown): string | undefined => {
    if (value === undefined) return undefined;
    if (typeof value !== "string" || value.trim() === "" || value.length > 200) {
      add(field, "Debe ser un texto de 1 a 200 caracteres.");
      return undefined;
    }
    return value;
  };
  const date = (field: keyof AuditEventFilters, value: unknown): Date | undefined => {
    if (value === undefined) return undefined;
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
      add(field, "Debe ser una fecha válida.");
      return undefined;
    }
    return value;
  };
  const integer = (field: keyof AuditEventFilters, value: unknown, fallback: number, max: number) => {
    if (value === undefined) return fallback;
    if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > max) {
      add(field, `Debe ser un número entero entre 1 y ${max}.`);
      return fallback;
    }
    return value;
  };

  const action = text("action", filters.action);
  if (action !== undefined && !isAuditAction(action)) add("action", "Acción desconocida.");

  const parsed = {
    entityType: text("entityType", filters.entityType),
    entityId: text("entityId", filters.entityId),
    actorId: text("actorId", filters.actorId),
    action: action as AuditAction | undefined,
    from: date("from", filters.from),
    to: date("to", filters.to),
    page: integer("page", filters.page, 1, Number.MAX_SAFE_INTEGER),
    pageSize: integer("pageSize", filters.pageSize, AUDIT_PAGE_SIZE_DEFAULT, AUDIT_PAGE_SIZE_MAX),
  };
  if (parsed.entityId !== undefined && parsed.entityType === undefined) {
    add("entityType", "Indica el tipo de entidad junto con su identificador.");
  }
  if (parsed.from && parsed.to && parsed.from >= parsed.to) {
    add("to", "Debe ser posterior a la fecha de inicio.");
  }

  if (Object.keys(errors).length > 0) throw new ValidationError(undefined, errors);
  return parsed;
}
