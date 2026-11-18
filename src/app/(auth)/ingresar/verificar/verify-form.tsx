"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { twoFactorErrorMessage } from "@/lib/auth-errors";

type Mode = "totp" | "backup";

export function VerifyForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("totp");
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [pending, setPending] = useState(false);
  // Mismo motivo que en sign-in-form.tsx: el estado se conserva entre navegaciones.
  const [navigating, startNavigation] = useTransition();
  const busy = pending || navigating;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const code = String(new FormData(event.currentTarget).get("code") ?? "").trim();
    // Regla 6: no se recuerda el dispositivo en v0 (trustDevice: false).
    const { error } =
      mode === "totp"
        ? await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, ""), trustDevice: false })
        : await authClient.twoFactor.verifyBackupCode({ code, trustDevice: false });

    if (error) {
      setError(twoFactorErrorMessage(error));
      setExpired(error.code === "INVALID_TWO_FACTOR_COOKIE");
      setPending(false);
      return;
    }
    setPending(false);
    startNavigation(() => {
      router.replace("/");
      router.refresh();
    });
  }

  function switchMode() {
    setMode(mode === "totp" ? "backup" : "totp");
    setError(null);
  }

  return (
    <form key={mode} onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error && (
        <Alert variant="destructive" aria-live="polite">
          <AlertDescription>
            {error}{" "}
            {expired && (
              <Link href="/ingresar" className="font-medium underline">
                Volver a ingresar
              </Link>
            )}
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">{mode === "totp" ? "Código de 6 dígitos" : "Código de respaldo"}</Label>
        <Input
          id="code"
          name="code"
          required
          autoFocus
          autoComplete="one-time-code"
          {...(mode === "totp"
            ? { inputMode: "numeric", pattern: "[0-9 ]*", maxLength: 7, placeholder: "123456" }
            : { placeholder: "xxxxx-xxxxx", spellCheck: false })}
        />
      </div>
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? "Verificando…" : "Verificar"}
      </Button>
      <Button type="button" variant="link" onClick={switchMode}>
        {mode === "totp" ? "Usar un código de respaldo" : "Usar el código de mi aplicación"}
      </Button>
    </form>
  );
}
