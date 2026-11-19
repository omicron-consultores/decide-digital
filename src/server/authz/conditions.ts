import type { PermissionCondition as DbPermissionCondition } from "@/generated/prisma/client";

/**
 * Catálogo de condiciones de permiso (spec 1.4, sección 3).
 *
 * Una condición expresa la RELACIÓN que debe tener el usuario con el recurso
 * para usar un permiso: "si es el responsable", "si es el proponente"... Cada
 * cliente decide en su paquete qué condición lleva cada permiso de cada rol;
 * aquí solo vive el catálogo cerrado y cómo se evalúa cada condición.
 */
export const PERMISSION_CONDITIONS = {
  NONE: "Sin condición",
  IS_RESPONSIBLE: "Si es el responsable del recurso",
  IS_PROPOSER: "Si es quien propuso el recurso",
  IS_VALIDATOR: "Si es el validador designado del recurso",
} as const satisfies Record<DbPermissionCondition, string>;

export type PermissionCondition = keyof typeof PERMISSION_CONDITIONS;

/**
 * Descripción neutra del recurso sobre el que se pide permiso (spec 1.4, regla 3).
 * No depende de tablas concretas: cada módulo arma este objeto con sus datos.
 */
export type AuthzResource = {
  /** Unidad dueña del recurso (para el alcance). */
  orgUnitId?: string;
  /** Usuario responsable (condición IS_RESPONSIBLE). */
  responsibleUserId?: string;
  /** Usuario que propuso el recurso (condición IS_PROPOSER). */
  proposedById?: string;
  /** Validador designado (condición IS_VALIDATOR). */
  validatorUserId?: string;
  /** Quien envió el compromiso a cierre (segregación de funciones). */
  submittedForReviewById?: string;
};

/** Campo del recurso que necesita cada condición (NONE no necesita ninguno). */
const CONDITION_FIELD: Record<
  Exclude<PermissionCondition, "NONE">,
  "responsibleUserId" | "proposedById" | "validatorUserId"
> = {
  IS_RESPONSIBLE: "responsibleUserId",
  IS_PROPOSER: "proposedById",
  IS_VALIDATOR: "validatorUserId",
};

/**
 * ¿Se cumple la condición para este usuario y recurso?
 *
 * Niega por defecto (spec 1.4, regla 4): si la condición necesita un dato y el
 * recurso no lo trae (o no hay recurso), devuelve `false`.
 */
export function conditionHolds(
  condition: PermissionCondition,
  userId: string,
  resource: AuthzResource | undefined,
): boolean {
  if (condition === "NONE") return true;
  const field = CONDITION_FIELD[condition];
  // Condición desconocida (dato corrupto en la base) → negar.
  if (!field) return false;
  const expected = resource?.[field];
  if (!expected || !userId) return false;
  return expected === userId;
}
