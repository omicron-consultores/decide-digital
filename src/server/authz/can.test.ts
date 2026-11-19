import { describe, expect, it } from "vitest";

import { ForbiddenError } from "@/server/errors";

import { assertCan, can, scopeWhere, type AuthzSubject } from "./can";
import type { PermissionCondition } from "./conditions";
import type { Permission } from "./permissions";

/**
 * Tests PUROS de can() (spec 1.4, sección 7): sin base de datos.
 * Los roles son ficticios y genéricos: la autorización depende solo de permiso,
 * alcance y condición, nunca del nombre del rol.
 */

const ME = "user-me";
const OTHER = "user-other";
const MY_UNIT = "unit-mine";
const CHILD_UNIT = "unit-child";
const FOREIGN_UNIT = "unit-foreign";

function subject(
  scope: "OWN_UNIT" | "ALL_UNITS",
  permissions: Partial<Record<Permission, PermissionCondition>>,
): AuthzSubject {
  return {
    userId: ME,
    membership: {
      scope,
      orgUnitIds: [MY_UNIT, CHILD_UNIT],
      permissions: new Map(Object.entries(permissions)),
    },
  };
}

describe("can — capa de permiso", () => {
  it("sin el permiso → no", () => {
    const ctx = subject("ALL_UNITS", { "topic.read": "NONE" });
    expect(can(ctx, "topic.create")).toBe(false);
  });

  it("con el permiso y sin condición → sí", () => {
    const ctx = subject("ALL_UNITS", { "topic.read": "NONE" });
    expect(can(ctx, "topic.read")).toBe(true);
  });

  it("sin usuario en el contexto → no", () => {
    const ctx = { ...subject("ALL_UNITS", { "topic.read": "NONE" }), userId: "" };
    expect(can(ctx, "topic.read")).toBe(false);
  });
});

describe("can — capa de alcance", () => {
  const own = subject("OWN_UNIT", { "topic.read": "NONE", "admin.users": "NONE", "audit.read": "NONE" });
  const all = subject("ALL_UNITS", { "topic.read": "NONE" });

  it("OWN_UNIT: recurso de su unidad → sí", () => {
    expect(can(own, "topic.read", { orgUnitId: MY_UNIT })).toBe(true);
  });

  it("OWN_UNIT: recurso de una unidad dependiente → sí", () => {
    expect(can(own, "topic.read", { orgUnitId: CHILD_UNIT })).toBe(true);
  });

  it("OWN_UNIT: recurso fuera de su alcance → no", () => {
    expect(can(own, "topic.read", { orgUnitId: FOREIGN_UNIT })).toBe(false);
  });

  it("OWN_UNIT: sin unidad en el recurso, el alcance no decide (regla 5)", () => {
    expect(can(own, "topic.read")).toBe(true);
    expect(can(own, "topic.read", {})).toBe(true);
  });

  it("ALL_UNITS: recurso de cualquier unidad → sí", () => {
    expect(can(all, "topic.read", { orgUnitId: FOREIGN_UNIT })).toBe(true);
  });

  it("admin.* y audit.read no dependen de la unidad", () => {
    expect(can(own, "admin.users", { orgUnitId: FOREIGN_UNIT })).toBe(true);
    expect(can(own, "audit.read", { orgUnitId: FOREIGN_UNIT })).toBe(true);
  });

  it("alcance desconocido (dato corrupto) → no", () => {
    const broken = {
      userId: ME,
      membership: { ...all.membership, scope: "SOMETHING_ELSE" as "ALL_UNITS" },
    };
    expect(can(broken, "topic.read")).toBe(false);
  });
});

describe("can — capa de condición", () => {
  const cases: Array<{
    condition: PermissionCondition;
    field: "responsibleUserId" | "proposedById" | "validatorUserId";
  }> = [
    { condition: "IS_RESPONSIBLE", field: "responsibleUserId" },
    { condition: "IS_PROPOSER", field: "proposedById" },
    { condition: "IS_VALIDATOR", field: "validatorUserId" },
  ];

  for (const { condition, field } of cases) {
    describe(condition, () => {
      const ctx = subject("ALL_UNITS", { "commitment.update": condition });

      it("condición cumplida → sí", () => {
        expect(can(ctx, "commitment.update", { [field]: ME })).toBe(true);
      });

      it("condición no cumplida → no", () => {
        expect(can(ctx, "commitment.update", { [field]: OTHER })).toBe(false);
      });

      it("dato faltante → no (niega por defecto)", () => {
        expect(can(ctx, "commitment.update", {})).toBe(false);
        expect(can(ctx, "commitment.update")).toBe(false);
      });
    });
  }

  it("otro campo del recurso no sustituye al que exige la condición", () => {
    const ctx = subject("ALL_UNITS", { "commitment.update": "IS_RESPONSIBLE" });
    expect(can(ctx, "commitment.update", { proposedById: ME, validatorUserId: ME })).toBe(false);
  });

  it("condición desconocida (dato corrupto) → no", () => {
    const ctx = subject("ALL_UNITS", {
      "commitment.update": "SOMETHING_ELSE" as PermissionCondition,
    });
    expect(can(ctx, "commitment.update", { responsibleUserId: ME })).toBe(false);
  });

  it("todo cumplido (permiso + alcance + condición) → sí", () => {
    const ctx = subject("OWN_UNIT", { "commitment.update": "IS_RESPONSIBLE" });
    expect(can(ctx, "commitment.update", { orgUnitId: MY_UNIT, responsibleUserId: ME })).toBe(true);
  });

  it("condición cumplida pero fuera de alcance → no", () => {
    const ctx = subject("OWN_UNIT", { "commitment.update": "IS_RESPONSIBLE" });
    expect(can(ctx, "commitment.update", { orgUnitId: FOREIGN_UNIT, responsibleUserId: ME })).toBe(
      false,
    );
  });
});

describe("can — segregación de funciones", () => {
  const validator = subject("ALL_UNITS", { "commitment.validate": "IS_VALIDATOR" });
  const unconditioned = subject("ALL_UNITS", { "commitment.validate": "NONE" });

  it("el validador puede validar lo que envió otra persona", () => {
    expect(can(validator, "commitment.validate", { validatorUserId: ME, submittedForReviewById: OTHER })).toBe(
      true,
    );
  });

  it("quien envió a cierre no puede validar, aunque sea el validador", () => {
    expect(can(validator, "commitment.validate", { validatorUserId: ME, submittedForReviewById: ME })).toBe(
      false,
    );
  });

  it("vale también si el rol tiene validate sin condición", () => {
    expect(can(unconditioned, "commitment.validate", { submittedForReviewById: ME })).toBe(false);
    expect(can(unconditioned, "commitment.validate", { submittedForReviewById: OTHER })).toBe(true);
  });

  it("sin saber quién envió a cierre → no (niega por defecto)", () => {
    expect(can(validator, "commitment.validate", { validatorUserId: ME })).toBe(false);
    expect(can(unconditioned, "commitment.validate")).toBe(false);
  });
});

describe("assertCan", () => {
  const ctx = subject("ALL_UNITS", { "topic.read": "NONE" });

  it("lanza ForbiddenError si can() es falso", () => {
    expect(() => assertCan(ctx, "topic.create")).toThrow(ForbiddenError);
  });

  it("no lanza si can() es verdadero", () => {
    expect(() => assertCan(ctx, "topic.read")).not.toThrow();
  });
});

describe("scopeWhere", () => {
  it("OWN_UNIT → filtra por su unidad y dependientes", () => {
    expect(scopeWhere(subject("OWN_UNIT", {}))).toEqual({ orgUnitId: { in: [MY_UNIT, CHILD_UNIT] } });
  });

  it("ALL_UNITS → sin filtro de unidad", () => {
    expect(scopeWhere(subject("ALL_UNITS", {}))).toEqual({});
  });

  it("alcance desconocido → el filtro más restrictivo", () => {
    const broken = subject("ALL_UNITS", {});
    const ctx = { membership: { ...broken.membership, scope: "SOMETHING_ELSE" as "ALL_UNITS" } };
    expect(scopeWhere(ctx)).toEqual({ orgUnitId: { in: [MY_UNIT, CHILD_UNIT] } });
  });
});
