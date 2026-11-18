"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";

import { signOutAction } from "@/app/actions/sign-out";
import { Button } from "@/components/ui/button";

/** Debe coincidir con SIGN_IN_PATH de src/server/auth/session.ts (que es solo de servidor). */
const SIGN_IN_PATH = "/ingresar";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    try {
      await signOutAction();
    } finally {
      // Navegación COMPLETA, no del router de Next.js: descarta el estado conservado
      // de todas las páginas (incluidas las internas, con datos del usuario) para que
      // nada de la sesión anterior quede en memoria ni se vea con "Atrás".
      window.location.replace(SIGN_IN_PATH);
    }
  }

  return (
    <Button type="button" variant="outline" onClick={handleSignOut} disabled={pending}>
      <LogOut aria-hidden />
      {pending ? "Saliendo…" : "Salir"}
    </Button>
  );
}
