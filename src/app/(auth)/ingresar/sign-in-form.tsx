"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { signInErrorMessage } from "@/lib/auth-errors";

export function SignInForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Con cacheComponents, Next.js 16 conserva el estado de las páginas que dejas
  // (React Activity). Si `pending` quedara en true, al volver a /ingresar el botón
  // seguiría deshabilitado. La navegación va en una transición: `navigating` se
  // apaga solo cuando termina, y `pending` se resetea siempre.
  const [navigating, startNavigation] = useTransition();
  const busy = pending || navigating;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const form = new FormData(event.currentTarget);
    const { data, error } = await authClient.signIn.email({
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    });

    if (error) {
      setError(signInErrorMessage(error));
      setPending(false);
      return;
    }
    // Contraseña correcta y doble factor activo → pedir el código.
    // Si no lo tiene activo, el inicio lo lleva a configurarlo.
    const needsCode = data !== null && "twoFactorRedirect" in data && data.twoFactorRedirect;
    setPending(false);
    startNavigation(() => {
      router.replace(needsCode ? "/ingresar/verificar" : "/");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error && (
        <Alert variant="destructive" aria-live="polite">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" name="email" type="email" autoComplete="username" inputMode="email" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? "Ingresando…" : "Ingresar"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        ¿Olvidaste tu contraseña? Pide al administrador que la restablezca.
      </p>
    </form>
  );
}
