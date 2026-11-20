import { describe, expect, it, vi } from "vitest";

import { prisma } from "@/server/db";
import { NoMembershipError } from "@/server/errors";
import {
  createOrgUnit,
  createRole,
  createTenant,
  createUser,
  createUserWithMembership,
  ctxFor,
} from "../../tests/helpers/factories";

// La sesión HTTP (Better Auth + cabeceras de Next) no existe en tests de Node:
// se reemplaza solo ese módulo. La base de datos sigue siendo la real (decide_test).
vi.mock("@/server/auth/session", () => ({
  requireUser: vi.fn(),
}));

describe("buildContext (getContext sin la capa HTTP)", () => {
  async function scenario() {
    const tenant = await createTenant({ slug: "cliente-a" });
    const unit = await createOrgUnit(tenant.id, { code: "GG" });
    const role = await createRole(tenant.id, {
      key: "gerente",
      scope: "ALL_UNITS",
      permissions: [
        "topic.read",
        "dashboard.view",
        { permission: "commitment.update", condition: "IS_RESPONSIBLE" },
      ],
    });
    return { tenant, unit, role };
  }

  it("arma el contexto desde la membresía en base de datos", async () => {
    const { tenant, unit, role } = await scenario();
    const { user, membership } = await createUserWithMembership({
      tenantId: tenant.id,
      orgUnitId: unit.id,
      roleId: role.id,
    });

    const ctx = await ctxFor(user.id);

    expect(ctx.userId).toBe(user.id);
    expect(ctx.tenantId).toBe(tenant.id);
    expect(ctx.tenant).toEqual({ slug: "cliente-a", name: tenant.name, timezone: "America/La_Paz" });
    expect(ctx.membership.id).toBe(membership.id);
    expect(ctx.membership.roleKey).toBe("gerente");
    expect(ctx.membership.scope).toBe("ALL_UNITS");
    expect(ctx.membership.orgUnitId).toBe(unit.id);
    expect(new Map(ctx.membership.permissions)).toEqual(
      new Map([
        ["commitment.update", "IS_RESPONSIBLE"],
        ["dashboard.view", "NONE"],
        ["topic.read", "NONE"],
      ]),
    );
    expect(ctx.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("usuario sin membresía → NoMembershipError", async () => {
    const user = await createUser();
    await expect(ctxFor(user.id)).rejects.toBeInstanceOf(NoMembershipError);
  });

  it("membresía inactiva → NoMembershipError", async () => {
    const { tenant, unit, role } = await scenario();
    const { user } = await createUserWithMembership({
      tenantId: tenant.id,
      orgUnitId: unit.id,
      roleId: role.id,
      isActive: false,
    });
    await expect(ctxFor(user.id)).rejects.toBeInstanceOf(NoMembershipError);
  });

  it("membresía vencida (endsAt pasado) → NoMembershipError", async () => {
    const { tenant, unit, role } = await scenario();
    const { user } = await createUserWithMembership({
      tenantId: tenant.id,
      orgUnitId: unit.id,
      roleId: role.id,
      startsAt: new Date(Date.now() - 2 * 86_400_000),
      endsAt: new Date(Date.now() - 86_400_000),
    });
    await expect(ctxFor(user.id)).rejects.toBeInstanceOf(NoMembershipError);
  });

  it("membresía que aún no empieza (startsAt futuro) → NoMembershipError", async () => {
    const { tenant, unit, role } = await scenario();
    const { user } = await createUserWithMembership({
      tenantId: tenant.id,
      orgUnitId: unit.id,
      roleId: role.id,
      startsAt: new Date(Date.now() + 86_400_000),
    });
    await expect(ctxFor(user.id)).rejects.toBeInstanceOf(NoMembershipError);
  });

  it("cliente inactivo → NoMembershipError", async () => {
    const { tenant, unit, role } = await scenario();
    const { user } = await createUserWithMembership({
      tenantId: tenant.id,
      orgUnitId: unit.id,
      roleId: role.id,
    });
    await prisma.tenant.update({ where: { id: tenant.id }, data: { isActive: false } });
    await expect(ctxFor(user.id)).rejects.toBeInstanceOf(NoMembershipError);
  });

  it("orgUnitIds incluye la unidad y sus descendientes (árbol de 3 niveles), no hermanas ni otro cliente", async () => {
    const tenant = await createTenant({ slug: "cliente-a" });
    const other = await createTenant({ slug: "cliente-b" });
    //   GG
    //   ├── GAF            ← membresía aquí
    //   │   ├── CONT
    //   │   │   └── TES    (inactiva: igual cuenta)
    //   │   └── RRHH
    //   └── GTEC           (hermana: fuera)
    const gg = await createOrgUnit(tenant.id, { code: "GG", kind: "GENERAL_MANAGEMENT" });
    const gaf = await createOrgUnit(tenant.id, { code: "GAF", parentId: gg.id });
    const cont = await createOrgUnit(tenant.id, { code: "CONT", parentId: gaf.id });
    const tes = await createOrgUnit(tenant.id, { code: "TES", parentId: cont.id, isActive: false });
    const rrhh = await createOrgUnit(tenant.id, { code: "RRHH", parentId: gaf.id });
    const gtec = await createOrgUnit(tenant.id, { code: "GTEC", parentId: gg.id });
    const foreign = await createOrgUnit(other.id, { code: "GAF", parentId: null });
    const role = await createRole(tenant.id, { key: "gerente" });
    const { user } = await createUserWithMembership({
      tenantId: tenant.id,
      orgUnitId: gaf.id,
      roleId: role.id,
    });

    const ctx = await ctxFor(user.id);

    expect(ctx.membership.orgUnitIds[0]).toBe(gaf.id);
    expect([...ctx.membership.orgUnitIds].sort()).toEqual([gaf.id, cont.id, tes.id, rrhh.id].sort());
    expect(ctx.membership.orgUnitIds).not.toContain(gg.id);
    expect(ctx.membership.orgUnitIds).not.toContain(gtec.id);
    expect(ctx.membership.orgUnitIds).not.toContain(foreign.id);
  });
});
