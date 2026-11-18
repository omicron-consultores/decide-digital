"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/server/auth/auth";
import { SIGN_IN_PATH } from "@/server/auth/session";

/**
 * Cierra la sesión. Better Auth borra la sesión en la base y, gracias al plugin
 * nextCookies, la cookie del navegador. La auditoría la registra el hook de auth.ts.
 */
export async function signOutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect(SIGN_IN_PATH);
}
