import type { Metadata } from "next";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Verificar código" };

/**
 * Segundo paso del ingreso. No exige sesión: entre la contraseña y el código el
 * usuario solo tiene una cookie temporal de doble factor (10 min), que Better
 * Auth comprueba al verificar el código.
 */
export default function VerifyPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Verificación en dos pasos</CardTitle>
        <CardDescription>Ingresa el código de 6 dígitos de tu aplicación de autenticación.</CardDescription>
      </CardHeader>
      <CardContent>
        <VerifyForm />
      </CardContent>
    </Card>
  );
}
