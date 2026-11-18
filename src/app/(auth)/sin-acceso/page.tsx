import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/sign-out-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveMembership } from "@/server/auth/membership";
import { HOME_PATH, requireUser } from "@/server/auth/session";

/** Lee la sesión en cada petición: puede bloquear (ver src/app/(app)/layout.tsx). */
export const instant = false;

export const metadata: Metadata = { title: "Sin acceso asignado" };

/** Usuario autenticado (con doble factor) pero sin pertenencia activa (regla 10). */
export default async function NoAccessPage() {
  const user = await requireUser();
  if (await getActiveMembership(user.id)) redirect(HOME_PATH);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Sin acceso asignado</CardTitle>
        <CardDescription>
          Tu cuenta no tiene un rol asignado en ninguna organización. Contacta al administrador
          para que te asigne uno.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignOutButton />
      </CardContent>
    </Card>
  );
}
