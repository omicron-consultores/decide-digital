import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/sign-out-button";
import { HOME_PATH, requireSession } from "@/server/auth/session";

import { TwoFactorSetup } from "./two-factor-setup";

/** Lee la sesión en cada petición: puede bloquear (ver src/app/(app)/layout.tsx). */
export const instant = false;

export const metadata: Metadata = { title: "Configurar doble factor" };

/**
 * Única pantalla accesible para un usuario con sesión pero sin doble factor
 * activado (spec 1.2, regla 3).
 */
export default async function TwoFactorSetupPage() {
  const session = await requireSession();
  if (session.user.twoFactorEnabled) redirect(HOME_PATH);

  return (
    <div className="flex flex-col gap-4">
      <TwoFactorSetup />
      <div className="flex justify-center">
        <SignOutButton />
      </div>
    </div>
  );
}
