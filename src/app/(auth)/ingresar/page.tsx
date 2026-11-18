import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getSession, HOME_PATH } from "@/server/auth/session";

import { SignInForm } from "./sign-in-form";

/** Lee la sesión en cada petición: puede bloquear (ver src/app/(app)/layout.tsx). */
export const instant = false;

export const metadata: Metadata = { title: "Ingresar" };

export default async function SignInPage() {
  // Con sesión ya iniciada, el inicio decide a dónde ir (doble factor, sin acceso…).
  if (await getSession()) redirect(HOME_PATH);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Ingresar</CardTitle>
        <CardDescription>Usa el correo y la contraseña de tu cuenta institucional.</CardDescription>
      </CardHeader>
      <CardContent>
        <SignInForm />
      </CardContent>
    </Card>
  );
}
