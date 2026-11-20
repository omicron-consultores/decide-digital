import { beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/server/db";
import { NO_DELETE_MODELS, tenantDb } from "@/server/tenant-db";

import { createTenantWithUser } from "../../../tests/helpers/factories";
import { AUDIT_ACTIONS } from "./actions";
import { audit } from "./audit";
import { isSensitiveKey, stripSensitive } from "./sanitize";

/** Auditoría de solo inserción (spec 1.5, sección 5). */

type Scenario = Awaited<ReturnType<typeof createTenantWithUser>>;

describe("audit() — registro dentro de la transacción", () => {
  let a: Scenario;

  beforeEach(async () => {
    a = await createTenantWithUser("cliente-a");
  });

  it("guarda tenantId, actorId y requestId del contexto", async () => {
    await tenantDb(a.ctx).$transaction(async (tx) => {
      await audit(tx, a.ctx, {
        action: "config.tenant_pack_applied",
        entityType: "OrgUnit",
        entityId: a.unit.id,
        before: { name: "Antes" },
        after: { name: "Después" },
      });
    });

    const events = await prisma.auditEvent.findMany();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      tenantId: a.tenant.id,
      actorId: a.user.id,
      action: "config.tenant_pack_applied",
      entityType: "OrgUnit",
      entityId: a.unit.id,
      before: { name: "Antes" },
      after: { name: "Después" },
      metadata: { requestId: a.ctx.requestId },
    });
  });

  it("si la transacción falla después de audit(), no queda ni el cambio ni el evento", async () => {
    await expect(
      tenantDb(a.ctx).$transaction(async (tx) => {
        const unit = await tx.orgUnit.create({
          data: { tenantId: a.tenant.id, code: "NUEVA", name: "Unidad nueva", kind: "MANAGEMENT" },
        });
        await audit(tx, a.ctx, {
          action: "config.tenant_pack_applied",
          entityType: "OrgUnit",
          entityId: unit.id,
          after: unit,
        });
        throw new Error("falla posterior");
      }),
    ).rejects.toThrow("falla posterior");

    expect(await prisma.orgUnit.count({ where: { code: "NUEVA" } })).toBe(0);
    expect(await prisma.auditEvent.count()).toBe(0);
  });

  it("elimina las claves sensibles de before/after al guardar", async () => {
    await tenantDb(a.ctx).$transaction(async (tx) => {
      await audit(tx, a.ctx, {
        action: "config.tenant_pack_applied",
        entityType: "User",
        entityId: a.user.id,
        before: { email: "x@test.local", passwordHash: "abc" },
        after: { email: "y@test.local", nested: { apiKey: "k", keyResultId: "kr-1" } },
      });
    });

    const event = await prisma.auditEvent.findFirstOrThrow();
    expect(event.before).toEqual({ email: "x@test.local" });
    expect(event.after).toEqual({ email: "y@test.local", nested: { keyResultId: "kr-1" } });
  });
});

describe("limpieza de datos sensibles", () => {
  it.each([
    "password",
    "passwordHash",
    "PASSWORD",
    "clientSecret",
    "accessToken",
    "refresh_token",
    "hash",
    "apiKey",
    "api_key",
    "privateKey",
    "APIKey",
    "secret_key",
  ])("%s es sensible", (key) => {
    expect(isSensitiveKey(key)).toBe(true);
  });

  it.each(["key", "keyResultId", "keyResults", "name", "email", "positionTitle", "value"])(
    "%s no es sensible",
    (key) => {
      expect(isSensitiveKey(key)).toBe(false);
    },
  );

  it("recorre objetos y arrays anidados sin modificar la entrada", () => {
    const input = {
      key: "alerts.offsetsDays",
      items: [{ token: "t", label: "a" }, { label: "b" }],
      deep: { level: { secret: "s", ok: 1 } },
      list: [1, "dos", null],
    };
    expect(stripSensitive(input)).toEqual({
      key: "alerts.offsetsDays",
      items: [{ label: "a" }, { label: "b" }],
      deep: { level: { ok: 1 } },
      list: [1, "dos", null],
    });
    expect(input.items[0]).toHaveProperty("token", "t");
  });
});

describe("solo inserción — barrera en la aplicación (tenantDb)", () => {
  let a: Scenario;
  let eventId: string;

  beforeEach(async () => {
    a = await createTenantWithUser("cliente-a");
    const event = await prisma.auditEvent.create({
      data: {
        tenantId: a.tenant.id,
        actorId: a.user.id,
        action: "auth.logout",
        entityType: "User",
        entityId: a.user.id,
      },
    });
    eventId = event.id;
  });

  const db = () => tenantDb(a.ctx);

  it("update y updateMany → error", async () => {
    await expect(
      db().auditEvent.update({ where: { id: eventId }, data: { action: "auth.login_failed" } }),
    ).rejects.toThrow(/solo inserción/);
    await expect(db().auditEvent.updateMany({ data: { action: "auth.login_failed" } })).rejects.toThrow(
      /solo inserción/,
    );
  });

  it("upsert → error", async () => {
    await expect(
      db().auditEvent.upsert({
        where: { id: eventId },
        create: { tenantId: a.tenant.id, action: "auth.logout", entityType: "User", entityId: a.user.id },
        update: { action: "auth.login_failed" },
      }),
    ).rejects.toThrow(/solo inserción/);
  });

  it("delete y deleteMany → error", async () => {
    await expect(db().auditEvent.delete({ where: { id: eventId } })).rejects.toThrow(
      /borrado físico/,
    );
    await expect(db().auditEvent.deleteMany()).rejects.toThrow(/borrado físico/);
  });

  it("el evento queda intacto", async () => {
    await Promise.allSettled([
      db().auditEvent.update({ where: { id: eventId }, data: { action: "auth.login_failed" } }),
      db().auditEvent.deleteMany(),
    ]);
    const event = await prisma.auditEvent.findUniqueOrThrow({ where: { id: eventId } });
    expect(event.action).toBe("auth.logout");
  });

  it("create sí está permitido", async () => {
    await db().auditEvent.create({
      data: { tenantId: a.tenant.id, action: "auth.logout", entityType: "User", entityId: a.user.id },
    });
    expect(await prisma.auditEvent.count()).toBe(2);
  });

  it("NO_DELETE_MODELS incluye AuditEvent", () => {
    expect(NO_DELETE_MODELS).toContain("AuditEvent");
  });
});

describe("solo inserción — barrera en la base de datos (trigger)", () => {
  beforeEach(async () => {
    const { tenant, user } = await createTenantWithUser("cliente-a");
    await prisma.auditEvent.create({
      data: {
        tenantId: tenant.id,
        actorId: user.id,
        action: "auth.logout",
        entityType: "User",
        entityId: user.id,
      },
    });
  });

  it("UPDATE por SQL directo → error de la base de datos", async () => {
    await expect(
      prisma.$executeRaw`UPDATE audit_events SET action = 'auth.login_failed'`,
    ).rejects.toThrow(/solo inserción: UPDATE no permitido/);
  });

  it("DELETE por SQL directo → error de la base de datos", async () => {
    await expect(prisma.$executeRaw`DELETE FROM audit_events`).rejects.toThrow(
      /solo inserción: DELETE no permitido/,
    );
  });

  it("también con el cliente Prisma base (sin tenantDb)", async () => {
    await expect(prisma.auditEvent.deleteMany()).rejects.toThrow(/solo inserción/);
    expect(await prisma.auditEvent.count()).toBe(1);
  });
});

describe("catálogo de acciones", () => {
  it("todas siguen el formato <módulo>.<verbo>", () => {
    for (const action of Object.keys(AUDIT_ACTIONS)) {
      expect(action).toMatch(/^[a-z]+\.[a-z_]+$/);
    }
  });
});
