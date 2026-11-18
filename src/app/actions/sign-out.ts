"use server";

import { headers } from "next/headers";

import { auth } from "@/server/auth/auth";

/**
 * Cierra la sesión. Better Auth borra la sesión en la base y, gracias al plugin
 * nextCookies, la cookie del navegador. La auditoría la registra el hook de auth.ts.
 *
 * No redirige aquí: el botón hace una navegación completa (ver sign-out-button.tsx)
 * para vaciar todo el estado y la caché del navegador de la sesión anterior.
 */
export async function signOutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
}
