import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, type AuthSession } from "./auth";

export const SIGN_IN_PATH = "/ingresar";
export const TWO_FACTOR_SETUP_PATH = "/configurar-doble-factor";
export const HOME_PATH = "/";

/**
 * Lee y valida la sesión de Better Auth contra la base de datos.
 * `cache` evita repetir la consulta si layout y página la piden en la misma petición.
 */
export const getSession = cache(async (): Promise<AuthSession | null> => {
  return auth.api.getSession({ headers: await headers() });
});

/**
 * Exige sesión válida, tenga o no el doble factor activado.
 * Solo para la pantalla de configuración del doble factor.
 */
export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) redirect(SIGN_IN_PATH);
  return session;
}

/**
 * BARRERA DE SEGURIDAD de las pantallas internas (spec 1.2, sección 6):
 * exige sesión válida Y doble factor activado. Si falta algo, redirige.
 *
 * El proxy (src/proxy.ts) solo hace una redirección rápida por cookie; la
 * comprobación real es esta. El contexto completo (cliente, permisos) llega con
 * getContext() en el punto 1.3.
 */
export async function requireUser(): Promise<AuthSession["user"]> {
  const session = await requireSession();
  if (!session.user.twoFactorEnabled) redirect(TWO_FACTOR_SETUP_PATH);
  return session.user;
}
