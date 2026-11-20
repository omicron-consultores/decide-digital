import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { beforeEach, describe, expect, it } from "vitest";

import { can, type AuthzResource } from "@/server/authz/can";
import { ALL_PERMISSIONS, type Permission } from "@/server/authz/permissions";
import type { Ctx } from "@/server/context";
import { prisma } from "@/server/db";
import { applyTenantPack } from "@/server/tenant-pack/apply";
import type { TenantPack } from "@/server/tenant-pack/types";

import demo from "../tenants/demo/tenant";
import endeAndina from "../tenants/ende-andina/tenant";
import { createUserWithMembership, ctxFor } from "./helpers/factories";

/**
 * Test de matriz (spec 1.4, sección 7).
 *
 * La tabla EXPECTED se copió a mano de la "Matriz v0" de
 * docs/05-roles-y-permisos.md, NO del paquete de cliente: si alguien cambia el
 * paquete sin cambiar el documento (o al revés), este test señala la celda.
 *
 * Cada contexto se arma por el camino real: applyTenantPack → membresía →
 * buildContext. Así también se prueba que las condiciones llegan de la
 * configuración hasta can().
 */

// --- Matriz v0 de docs/05-roles-y-permisos.md --------------------------------

/**
 * Leyenda (celdas del documento):
 * - `Y`  ✔ permitido.
 * - `J`  ◐ con justificación: es validación del módulo de temas, no autorización → como ✔.
 * - `U`  ◐ su unidad / alcance: permitido dentro de su unidad y dependientes.
 * - `A`  ◐ su unidad + temas en agenda donde participa. La parte "agenda" llega
 *        con reuniones (2.3, fuera de alcance de 1.4) → hoy se comprueba como `U`.
 * - `R`  ◐ si es responsable · `P` ◐ si es proponente · `V` ◐ si es validador.
 * - `-`  — no permitido.
 */
type Cell = "Y" | "J" | "U" | "A" | "R" | "P" | "V" | "-";

const ROLES = ["GENERAL_MANAGER", "SECRETARIAT", "AREA_MANAGER", "SUPPORT_USER", "FUNCTIONAL_ADMIN"] as const;
type RoleKey = (typeof ROLES)[number];

/** Columna "Alcance" de la tabla de roles plantilla. */
const EXPECTED_SCOPE: Record<RoleKey, "ALL_UNITS" | "OWN_UNIT"> = {
  GENERAL_MANAGER: "ALL_UNITS",
  SECRETARIAT: "ALL_UNITS",
  AREA_MANAGER: "OWN_UNIT",
  SUPPORT_USER: "OWN_UNIT",
  FUNCTIONAL_ADMIN: "ALL_UNITS",
};

// prettier-ignore
const EXPECTED: Record<Permission, [gg: Cell, sec: Cell, area: Cell, support: Cell, admin: Cell]> = {
  "topic.read":               ["Y", "Y", "A", "U", "-"],
  "topic.create":             ["Y", "Y", "Y", "Y", "-"],
  "topic.submit":             ["Y", "Y", "Y", "-", "-"],
  "topic.return":             ["Y", "Y", "-", "-", "-"],
  "topic.withdraw":           ["Y", "-", "P", "-", "-"],
  "topic.urgency_exception":  ["Y", "-", "J", "-", "-"],
  "document.upload":          ["Y", "Y", "Y", "Y", "-"],
  "document.read":            ["Y", "Y", "U", "U", "-"],
  "meeting.manage":           ["Y", "Y", "-", "-", "-"],
  "decision.record":          ["Y", "Y", "-", "-", "-"],
  "decision.cancel":          ["Y", "-", "-", "-", "-"],
  "commitment.update":        ["R", "Y", "R", "-", "-"],
  "commitment.reschedule":    ["Y", "Y", "R", "-", "-"],
  "commitment.submit_review": ["R", "-", "R", "-", "-"],
  "commitment.validate":      ["V", "V", "V", "-", "-"],
  "commitment.cancel":        ["Y", "Y", "-", "-", "-"],
  "keyresult.manage":         ["Y", "Y", "U", "-", "-"],
  "dashboard.view":           ["Y", "Y", "U", "-", "-"],
  "report.export":            ["Y", "Y", "U", "-", "-"],
  "admin.users":              ["-", "-", "-", "-", "Y"],
  "admin.config":             ["-", "-", "-", "-", "Y"],
  "audit.read":               ["Y", "Y", "-", "-", "Y"],
};

/** Permisos que no dependen de unidad (regla de producto, spec 1.4 sección 3). */
const UNIT_INDEPENDENT = new Set<Permission>(["admin.users", "admin.config", "audit.read"]);

const CONDITION_FIELD = {
  R: "responsibleUserId",
  P: "proposedById",
  V: "validatorUserId",
} as const;

// --- Escenarios ----------------------------------------------------------------

/**
 * Todos los usuarios de prueba se ubican en una gerencia de área (no en la raíz),
 * para que "otra unidad" exista para todos los roles y el alcance se compruebe
 * siempre, incluido ALL_UNITS.
 */
const PACKS: Array<{ pack: TenantPack; ownUnit: string; foreignUnit: string }> = [
  { pack: endeAndina, ownUnit: "GAF", foreignUnit: "GOM" },
  // Demo declara la misma estructura de roles: debe cumplir la misma matriz.
  { pack: demo, ownUnit: "DAF", foreignUnit: "DOP" },
];

const OTHER_USER = "user-someone-else";

type Scenario = { name: string; resource?: AuthzResource; expected: boolean };

function scenarios(cell: Cell, permission: Permission, role: RoleKey, me: string, own: string, foreign: string) {
  // Base de todo recurso: lo envió a cierre otra persona (para que la segregación
  // de funciones no interfiera; se prueba aparte).
  const base: AuthzResource = { submittedForReviewById: OTHER_USER };
  const crossUnitAllowed = EXPECTED_SCOPE[role] === "ALL_UNITS" || UNIT_INDEPENDENT.has(permission);
  const list: Scenario[] = [];

  switch (cell) {
    case "Y":
    case "J":
      list.push(
        { name: "sin recurso", resource: undefined, expected: true },
        { name: "recurso de su unidad", resource: { ...base, orgUnitId: own }, expected: true },
        { name: "recurso de otra unidad", resource: { ...base, orgUnitId: foreign }, expected: crossUnitAllowed },
      );
      break;
    case "U":
    case "A":
      list.push(
        { name: "recurso de su unidad", resource: { ...base, orgUnitId: own }, expected: true },
        { name: "recurso de otra unidad", resource: { ...base, orgUnitId: foreign }, expected: false },
      );
      break;
    case "R":
    case "P":
    case "V": {
      const field = CONDITION_FIELD[cell];
      list.push(
        { name: "cumple la condición", resource: { ...base, orgUnitId: own, [field]: me }, expected: true },
        { name: "no cumple la condición", resource: { ...base, orgUnitId: own, [field]: OTHER_USER }, expected: false },
        { name: "sin el dato de la condición", resource: { ...base, orgUnitId: own }, expected: false },
        {
          name: "cumple la condición en otra unidad",
          resource: { ...base, orgUnitId: foreign, [field]: me },
          expected: crossUnitAllowed,
        },
      );
      break;
    }
    case "-":
      list.push(
        { name: "sin recurso", resource: undefined, expected: false },
        {
          name: "recurso propio en todo sentido",
          resource: { orgUnitId: own, responsibleUserId: me, proposedById: me, validatorUserId: me, submittedForReviewById: OTHER_USER },
          expected: false,
        },
      );
      break;
  }
  return list;
}

// --- Tests ---------------------------------------------------------------------

describe.each(PACKS)("matriz v0 — paquete $pack.tenant.slug", ({ pack, ownUnit, foreignUnit }) => {
  let contexts: Record<RoleKey, Ctx>;
  let unitIds: { own: string; foreign: string };

  beforeEach(async () => {
    await applyTenantPack(prisma, pack);
    const tenant = await prisma.tenant.findUniqueOrThrow({ where: { slug: pack.tenant.slug } });
    const units = await prisma.orgUnit.findMany({ where: { tenantId: tenant.id } });
    const unitId = (code: string) => units.find((u) => u.code === code)!.id;
    unitIds = { own: unitId(ownUnit), foreign: unitId(foreignUnit) };

    const entries = await Promise.all(
      ROLES.map(async (key) => {
        const role = await prisma.role.findUniqueOrThrow({
          where: { tenantId_key: { tenantId: tenant.id, key } },
        });
        const { user } = await createUserWithMembership({
          tenantId: tenant.id,
          orgUnitId: unitIds.own,
          roleId: role.id,
        });
        return [key, await ctxFor(user.id)] as const;
      }),
    );
    contexts = Object.fromEntries(entries) as Record<RoleKey, Ctx>;
  });

  it("la tabla esperada cubre todo el catálogo de permisos", () => {
    expect(Object.keys(EXPECTED).sort()).toEqual([...ALL_PERMISSIONS].sort());
  });

  it("el paquete define exactamente los roles del documento, con su alcance", () => {
    expect(pack.roles.map((r) => r.key).sort()).toEqual([...ROLES].sort());
    for (const role of ROLES) {
      expect({ role, scope: contexts[role].membership.scope }).toEqual({ role, scope: EXPECTED_SCOPE[role] });
    }
  });

  it("cada rol puede / no puede cada acción según la matriz", () => {
    const mismatches: string[] = [];
    for (const [permission, row] of Object.entries(EXPECTED) as Array<[Permission, Cell[]]>) {
      ROLES.forEach((role, column) => {
        const cell = row[column];
        const ctx = contexts[role];
        for (const s of scenarios(cell, permission, role, ctx.userId, unitIds.own, unitIds.foreign)) {
          const actual = can(ctx, permission, s.resource);
          if (actual !== s.expected) {
            mismatches.push(
              `${role} · ${permission} [${cell}] · ${s.name}: esperado ${s.expected}, obtenido ${actual}`,
            );
          }
        }
      });
    }
    // Lista todas las celdas que difieren, no solo la primera.
    expect(mismatches).toEqual([]);
  });

  it("segregación: quien envió a cierre no valida, aunque sea el validador", () => {
    for (const [permission, row] of Object.entries(EXPECTED) as Array<[Permission, Cell[]]>) {
      if (permission !== "commitment.validate") continue;
      ROLES.forEach((role, column) => {
        if (row[column] !== "V") return;
        const ctx = contexts[role];
        const resource = { orgUnitId: unitIds.own, validatorUserId: ctx.userId };
        expect(can(ctx, permission, { ...resource, submittedForReviewById: ctx.userId }), role).toBe(false);
        expect(can(ctx, permission, { ...resource, submittedForReviewById: OTHER_USER }), role).toBe(true);
      });
    }
  });
});

// --- Guardián: el producto no conoce roles concretos (CLAUDE.md, regla 10) -----

describe("src/server/authz no menciona roles de ningún cliente", () => {
  const dir = fileURLToPath(new URL("../src/server/authz/", import.meta.url));
  const roleKeys = [...new Set(PACKS.flatMap(({ pack }) => pack.roles.map((r) => r.key)))];

  it.each(readdirSync(dir).filter((f) => f.endsWith(".ts")))("%s", (file) => {
    const source = readFileSync(`${dir}${file}`, "utf8");
    expect(roleKeys.filter((key) => source.includes(key))).toEqual([]);
  });
});
