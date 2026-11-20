import { beforeEach, describe, expect, it } from "vitest";

import type { Ctx } from "@/server/context";
import { prisma } from "@/server/db";
import { ForbiddenError, ValidationError } from "@/server/errors";

import {
  createOrgUnit,
  createRole,
  createTenant,
  createUserWithMembership,
  ctxFor,
} from "../../../tests/helpers/factories";
import type { AuditAction } from "./actions";
import { listAuditEvents } from "./queries";

/** listAuditEvents (spec 1.5, regla 8): permiso, aislamiento, filtros y orden. */

async function scenario(slug: string, permissions: string[]) {
  const tenant = await createTenant({ slug });
  const unit = await createOrgUnit(tenant.id, { code: "GG" });
  const role = await createRole(tenant.id, { key: "rol", permissions });
  const { user } = await createUserWithMembership({
    tenantId: tenant.id,
    orgUnitId: unit.id,
    roleId: role.id,
  });
  return { tenant, user, ctx: await ctxFor(user.id) };
}

async function event(
  tenantId: string,
  data: { action: AuditAction; actorId?: string | null; entityType?: string; entityId?: string; createdAt: Date },
) {
  return prisma.auditEvent.create({
    data: {
      tenantId,
      actorId: data.actorId ?? null,
      action: data.action,
      entityType: data.entityType ?? "User",
      entityId: data.entityId ?? "e-1",
      createdAt: data.createdAt,
    },
  });
}

const at = (iso: string) => new Date(iso);

describe("listAuditEvents", () => {
  let auditor: Ctx;
  let auditorId: string;
  let tenantA: string;

  beforeEach(async () => {
    const a = await scenario("cliente-a", ["audit.read"]);
    const b = await scenario("cliente-b", ["audit.read"]);
    auditor = a.ctx;
    auditorId = a.user.id;
    tenantA = a.tenant.id;

    await event(tenantA, { action: "auth.login_succeeded", actorId: auditorId, createdAt: at("2026-11-01T10:00:00Z") });
    await event(tenantA, { action: "auth.logout", actorId: auditorId, createdAt: at("2026-11-02T10:00:00Z") });
    await event(tenantA, {
      action: "config.tenant_pack_applied",
      entityType: "Tenant",
      entityId: tenantA,
      createdAt: at("2026-11-03T10:00:00Z"),
    });
    await event(b.tenant.id, { action: "auth.logout", actorId: b.user.id, createdAt: at("2026-11-04T10:00:00Z") });
  });

  it("sin audit.read → ForbiddenError", async () => {
    const other = await scenario("cliente-c", ["topic.read"]);
    await expect(listAuditEvents(other.ctx)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("devuelve solo eventos de su cliente, del más reciente al más antiguo", async () => {
    const result = await listAuditEvents(auditor);
    expect(result.total).toBe(3);
    expect(result.items.every((e) => e.tenantId === tenantA)).toBe(true);
    expect(result.items.map((e) => e.action)).toEqual([
      "config.tenant_pack_applied",
      "auth.logout",
      "auth.login_succeeded",
    ]);
  });

  it("filtra por acción, actor y entidad", async () => {
    expect((await listAuditEvents(auditor, { action: "auth.logout" })).items).toHaveLength(1);
    expect((await listAuditEvents(auditor, { actorId: auditorId })).total).toBe(2);
    const byEntity = await listAuditEvents(auditor, { entityType: "Tenant", entityId: tenantA });
    expect(byEntity.items.map((e) => e.action)).toEqual(["config.tenant_pack_applied"]);
  });

  it("filtra por rango de fechas (desde inclusive, hasta exclusive)", async () => {
    const result = await listAuditEvents(auditor, {
      from: at("2026-11-02T10:00:00Z"),
      to: at("2026-11-03T10:00:00Z"),
    });
    expect(result.items.map((e) => e.action)).toEqual(["auth.logout"]);
  });

  it("pagina", async () => {
    const page2 = await listAuditEvents(auditor, { page: 2, pageSize: 2 });
    expect(page2).toMatchObject({ total: 3, page: 2, pageSize: 2 });
    expect(page2.items.map((e) => e.action)).toEqual(["auth.login_succeeded"]);
  });

  it("filtros inválidos → ValidationError", async () => {
    await expect(listAuditEvents(auditor, { pageSize: 500 })).rejects.toBeInstanceOf(ValidationError);
    await expect(
      listAuditEvents(auditor, { action: "topic.borrar" as AuditAction }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(listAuditEvents(auditor, { entityId: "x" })).rejects.toBeInstanceOf(ValidationError);
    await expect(
      listAuditEvents(auditor, { from: at("2026-11-05T00:00:00Z"), to: at("2026-11-01T00:00:00Z") }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});
