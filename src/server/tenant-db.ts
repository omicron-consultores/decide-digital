import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/server/context";
import { prisma } from "@/server/db";
import { NotFoundError, TenantMismatchError } from "@/server/errors";

/**
 * Modelos de negocio con columna `tenantId` (spec 1.3, regla 4).
 *
 * Al agregar un modelo con `tenantId` al esquema, AGREGARLO AQUÍ: el test
 * "cobertura" de tenant-db.test.ts falla si falta alguno.
 */
export const TENANT_SCOPED_MODELS = [
  "TenantSetting",
  "TenantCounter",
  "OrgUnit",
  "Role",
  "RolePermission",
  "Membership",
  "AuditEvent",
] as const satisfies readonly Prisma.ModelName[];

export type TenantScopedModel = (typeof TENANT_SCOPED_MODELS)[number];

const SCOPED = new Set<string>(TENANT_SCOPED_MODELS);

/**
 * Modelos sin borrado físico (spec 1.5, regla 4; CLAUDE.md, regla 7): `delete` y
 * `deleteMany` fallan. Los registros de negocio se anulan con `cancelledAt`.
 * Se ampliará en F2 con Topic, Decision, Commitment, Document…
 */
export const NO_DELETE_MODELS = ["AuditEvent"] as const satisfies readonly TenantScopedModel[];

/**
 * Modelos de solo inserción (spec 1.5, regla 3): además de no borrarse, no se
 * modifican (`update*`, `upsert`). Segunda barrera: el trigger de la migración
 * `audit_append_only` en PostgreSQL.
 */
export const APPEND_ONLY_MODELS = ["AuditEvent"] as const satisfies readonly TenantScopedModel[];

const NO_DELETE = new Set<string>([...NO_DELETE_MODELS, ...APPEND_ONLY_MODELS]);
const APPEND_ONLY = new Set<string>(APPEND_ONLY_MODELS);

/** Lecturas: se añade `tenantId` al `where`. */
const READ_OPERATIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

/** Escrituras sobre registros existentes: `tenantId` en el `where` y no se puede cambiar. */
const UPDATE_OPERATIONS = new Set(["update", "updateMany", "updateManyAndReturn"]);
const DELETE_OPERATIONS = new Set(["delete", "deleteMany"]);

/** Creaciones: se fija `tenantId`; si trae otro, error. */
const CREATE_OPERATIONS = new Set(["create", "createMany", "createManyAndReturn"]);

/** Datos que `tenantDb` necesita del contexto: solo el cliente. */
export type TenantScope = Pick<Ctx, "tenantId">;

// Los argumentos llegan tipados como unión de todos los modelos y operaciones;
// aquí solo los inspeccionamos como objetos genéricos. Prisma vuelve a validar
// la forma exacta al ejecutar `query(args)`.
type LooseArgs = Record<string, unknown>;
type LooseData = Record<string, unknown>;

/**
 * Cliente Prisma filtrado por cliente (spec 1.3, regla 3; CLAUDE.md, regla 1).
 *
 * Todo acceso a datos de negocio desde módulos y servicios pasa por aquí. La
 * extensión intercepta CADA consulta antes de enviarla a la base y:
 * - lecturas, `update*`, `delete*`: añade `tenantId = ctx.tenantId` al `where`
 *   (en `findUnique`/`update`/`delete` junto al id: Prisma acepta campos no
 *   únicos adicionales en un `where` único);
 * - `create*`: fija `tenantId`; si el dato trae otro → `TenantMismatchError`;
 * - `upsert`: ambas cosas;
 * - `update`/`delete` de un registro que no está en el cliente → `NotFoundError`
 *   (igual que si no existiera: no se revela que existe en otro cliente).
 *
 * Además falla (en vez de dejar pasar sin filtro):
 * - con modelos sin `tenantId` (`Tenant`, tablas de Better Auth): no son de
 *   módulos de negocio; los usan auth/, tenant-pack/ y el seed con el cliente base;
 * - con SQL crudo (`$queryRaw`, `$executeRaw`…), que la extensión no puede filtrar;
 * - con escrituras que intentan fijar el cliente por relación (`tenant: {...}`);
 * - con `delete*` sobre `NO_DELETE_MODELS` y con `update*`/`upsert`/`delete*`
 *   sobre `APPEND_ONLY_MODELS` (spec 1.5).
 *
 * NO cubre escrituras anidadas entre modelos de negocio (crear o conectar
 * registros relacionados dentro de otra escritura): ver regla 5 de la spec.
 * Las creaciones deben usar claves foráneas escalares (`orgUnitId`, `roleId`).
 */
export function tenantDb(scope: TenantScope) {
  const { tenantId } = scope;
  if (!tenantId) {
    throw new Error("tenantDb() requiere un contexto con tenantId.");
  }

  const assertSameTenant = (data: unknown, model: string): LooseData => {
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      throw new Error(`tenantDb: datos inválidos para ${model}.`);
    }
    const record = data as LooseData;
    if ("tenant" in record) {
      // Fijar el cliente por relación (`tenant: { connect }`) saltaría el control.
      throw new TenantMismatchError();
    }
    if ("tenantId" in record && record.tenantId !== tenantId) {
      throw new TenantMismatchError();
    }
    return record;
  };

  const withTenantWhere = (args: LooseArgs): LooseArgs => ({
    ...args,
    // Va DESPUÉS del spread: un `tenantId` que venga en el where se reemplaza.
    where: { ...((args.where as LooseData | undefined) ?? {}), tenantId },
  });

  const forCreate = (data: unknown, model: string): LooseData => ({
    ...assertSameTenant(data, model),
    tenantId,
  });

  return prisma.$extends({
    name: "tenant-isolation",
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!SCOPED.has(model)) {
            throw new Error(
              `tenantDb: el modelo ${model} no tiene tenantId y no se accede desde módulos de negocio.`,
            );
          }

          if (DELETE_OPERATIONS.has(operation) && NO_DELETE.has(model)) {
            throw new Error(
              `tenantDb: ${model} no admite borrado físico ("${operation}"). Anula el registro (cancelledAt).`,
            );
          }
          if ((UPDATE_OPERATIONS.has(operation) || operation === "upsert") && APPEND_ONLY.has(model)) {
            throw new Error(`tenantDb: ${model} es de solo inserción; "${operation}" no está permitido.`);
          }

          const input = (args ?? {}) as LooseArgs;
          let next: LooseArgs;

          if (READ_OPERATIONS.has(operation) || DELETE_OPERATIONS.has(operation)) {
            next = withTenantWhere(input);
          } else if (UPDATE_OPERATIONS.has(operation)) {
            assertSameTenant(input.data, model);
            next = withTenantWhere(input);
          } else if (CREATE_OPERATIONS.has(operation)) {
            const data = Array.isArray(input.data)
              ? input.data.map((item) => forCreate(item, model))
              : forCreate(input.data, model);
            next = { ...input, data };
          } else if (operation === "upsert") {
            assertSameTenant(input.update, model);
            next = { ...withTenantWhere(input), create: forCreate(input.create, model) };
          } else {
            // Operación que esta extensión no conoce (p. ej. una nueva de Prisma):
            // mejor fallar que dejarla pasar sin filtro.
            throw new Error(`tenantDb: operación no soportada "${operation}" en ${model}.`);
          }

          try {
            return await query(next as typeof args);
          } catch (error) {
            // P2025: el registro no existe DENTRO de este cliente (update, delete,
            // *OrThrow). Se responde igual que "no existe".
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
              throw new NotFoundError();
            }
            throw error;
          }
        },
      },
      $queryRaw: rawQueryBlocked,
      $executeRaw: rawQueryBlocked,
      $queryRawUnsafe: rawQueryBlocked,
      $executeRawUnsafe: rawQueryBlocked,
    },
  });
}

function rawQueryBlocked(): never {
  throw new Error(
    "tenantDb: SQL crudo no permitido (no se puede filtrar por cliente). Usa la API de Prisma.",
  );
}

/** Tipo del cliente filtrado (también el de `tx` dentro de `$transaction`). */
export type TenantDb = ReturnType<typeof tenantDb>;
