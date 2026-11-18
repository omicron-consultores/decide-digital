/**
 * Usuarios FICTICIOS de desarrollo (spec 1.2, sección 4).
 *
 * - Solo se crean si NODE_ENV !== "production" y SEED_DEV_USERS === "true".
 * - Un usuario por rol y por cliente, con correo @<slug>.demo.local.
 * - Contraseña común tomada de SEED_DEV_PASSWORD (nunca escrita en el código).
 * - Sin doble factor: así se prueba la configuración la primera vez.
 *
 * Vive en prisma/ (no en tenants/): tenants/ no lleva listas de usuarios (regla 11)
 * y src/ es producto neutro (regla 10).
 *
 * Las cuentas se escriben directo con Prisma porque el alta pública de Better Auth
 * está desactivada. Se reproduce lo que Better Auth guarda para correo y
 * contraseña: `users` + `accounts` (providerId "credential", accountId = id del
 * usuario, password = hash de better-auth/crypto).
 */
import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";

import type { PrismaClient } from "../src/generated/prisma/client";

interface DevUser {
  localPart: string;
  name: string;
  roleKey: string;
  unitCode: string;
  positionTitle: string;
}

/** Por slug de cliente. Nombres y cargos genéricos: nada de datos reales. */
const DEV_USERS: Record<string, DevUser[]> = {
  "ende-andina": [
    { localPart: "gg", name: "Usuario Demo GG", roleKey: "GENERAL_MANAGER", unitCode: "GG", positionTitle: "Gerente General (demo)" },
    { localPart: "secretaria", name: "Usuario Demo Secretaría", roleKey: "SECRETARIAT", unitCode: "GG", positionTitle: "Secretaría de Gerencia General (demo)" },
    { localPart: "gerente", name: "Usuario Demo Gerente", roleKey: "AREA_MANAGER", unitCode: "GAF", positionTitle: "Gerente de área (demo)" },
    { localPart: "apoyo", name: "Usuario Demo Apoyo", roleKey: "SUPPORT_USER", unitCode: "AL", positionTitle: "Profesional de apoyo (demo)" },
    { localPart: "admin", name: "Usuario Demo Admin", roleKey: "FUNCTIONAL_ADMIN", unitCode: "GG", positionTitle: "Administrador funcional (demo)" },
  ],
  demo: [
    { localPart: "gg", name: "Usuario Demo DG", roleKey: "GENERAL_MANAGER", unitCode: "DG", positionTitle: "Director General (demo)" },
    { localPart: "secretaria", name: "Usuario Demo Secretaría", roleKey: "SECRETARIAT", unitCode: "DG", positionTitle: "Secretaría de Dirección General (demo)" },
    { localPart: "gerente", name: "Usuario Demo Director", roleKey: "AREA_MANAGER", unitCode: "DAF", positionTitle: "Director de área (demo)" },
    { localPart: "apoyo", name: "Usuario Demo Apoyo", roleKey: "SUPPORT_USER", unitCode: "AJ", positionTitle: "Profesional de apoyo (demo)" },
    { localPart: "admin", name: "Usuario Demo Admin", roleKey: "FUNCTIONAL_ADMIN", unitCode: "DG", positionTitle: "Administrador funcional (demo)" },
  ],
};

const MIN_PASSWORD_LENGTH = 12;

export function shouldSeedDevUsers(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.SEED_DEV_USERS === "true";
}

/**
 * Crea (o actualiza) los usuarios de desarrollo. Idempotente: si el correo ya
 * existe, actualiza nombre, contraseña y membresía, y NO toca su doble factor.
 */
export async function seedDevUsers(prisma: PrismaClient): Promise<string[]> {
  const password = process.env.SEED_DEV_PASSWORD ?? "";
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `SEED_DEV_USERS=true exige SEED_DEV_PASSWORD de al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    );
  }
  const passwordHash = await hashPassword(password);
  const created: string[] = [];

  for (const [slug, users] of Object.entries(DEV_USERS)) {
    const tenant = await prisma.tenant.findUnique({ where: { slug } });
    if (!tenant) throw new Error(`Seed de usuarios: no existe el cliente "${slug}".`);

    for (const devUser of users) {
      const email = `${devUser.localPart}@${slug}.demo.local`;

      await prisma.$transaction(async (tx) => {
        const role = await tx.role.findUniqueOrThrow({
          where: { tenantId_key: { tenantId: tenant.id, key: devUser.roleKey } },
        });
        const orgUnit = await tx.orgUnit.findUniqueOrThrow({
          where: { tenantId_code: { tenantId: tenant.id, code: devUser.unitCode } },
        });

        const user = await tx.user.upsert({
          where: { email },
          create: { id: randomUUID(), email, name: devUser.name, emailVerified: true },
          update: { name: devUser.name },
        });

        const credential = await tx.account.findFirst({
          where: { userId: user.id, providerId: "credential" },
        });
        if (credential) {
          await tx.account.update({ where: { id: credential.id }, data: { password: passwordHash } });
        } else {
          await tx.account.create({
            data: {
              id: randomUUID(),
              userId: user.id,
              accountId: user.id,
              providerId: "credential",
              password: passwordHash,
            },
          });
        }

        const membership = {
          orgUnitId: orgUnit.id,
          roleId: role.id,
          positionTitle: devUser.positionTitle,
          isActive: true,
        };
        await tx.membership.upsert({
          where: { tenantId_userId: { tenantId: tenant.id, userId: user.id } },
          create: { tenantId: tenant.id, userId: user.id, ...membership },
          update: membership,
        });
      });

      created.push(email);
    }
  }
  return created;
}
