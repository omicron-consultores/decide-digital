"use client";

import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { twoFactorErrorMessage } from "@/lib/auth-errors";

interface Enrollment {
  totpURI: string;
  backupCodes: string[];
}

type Step = 1 | 2 | 3;

/**
 * Configuración del doble factor en tres pasos (spec 1.2, regla 4):
 * 1. contraseña → 2. QR + clave manual + 10 códigos de respaldo → 3. primer código.
 * Hasta el paso 3, Better Auth guarda el secreto como "no verificado" y el
 * usuario sigue sin doble factor activado.
 */
export function TwoFactorSetup() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [savedCodes, setSavedCodes] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    const { data, error } = await authClient.twoFactor.enable({ password });
    setPending(false);
    if (error || !data || !("totpURI" in data)) {
      setError(error ? twoFactorErrorMessage(error) : "No se pudo iniciar la configuración.");
      return;
    }
    setEnrollment({ totpURI: data.totpURI, backupCodes: data.backupCodes });
    setStep(2);
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const code = String(new FormData(event.currentTarget).get("code") ?? "").replace(/\s/g, "");
    const { error } = await authClient.twoFactor.verifyTotp({ code });
    if (error) {
      setError(twoFactorErrorMessage(error));
      setPending(false);
      return;
    }
    router.replace("/");
    router.refresh();
  }

  async function copyCodes() {
    if (!enrollment) return;
    try {
      await navigator.clipboard.writeText(enrollment.backupCodes.join("\n"));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <p className="text-sm text-muted-foreground">Paso {step} de 3</p>
        <CardTitle className="text-xl">Configura la verificación en dos pasos</CardTitle>
        <CardDescription>
          Para entrar necesitarás tu contraseña y un código de tu celular. Instala Google
          Authenticator o Microsoft Authenticator antes de continuar.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && (
          <Alert variant="destructive" aria-live="polite">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {step === 1 && (
          <form onSubmit={handlePassword} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Confirma tu contraseña</Label>
              <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Comprobando…" : "Continuar"}
            </Button>
          </form>
        )}

        {step === 2 && enrollment && (
          <div className="flex flex-col gap-4">
            <p className="text-sm">Escanea este código con tu aplicación de autenticación:</p>
            <div className="flex justify-center rounded-lg bg-white p-4">
              <QRCodeSVG value={enrollment.totpURI} size={192} title="Código QR para la aplicación de autenticación" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm text-muted-foreground">¿No puedes escanearlo? Ingresa esta clave a mano:</p>
              <code className="break-all rounded-md bg-muted px-2 py-1 font-mono text-sm">
                {secretFromUri(enrollment.totpURI)}
              </code>
            </div>

            <Alert>
              <AlertTitle>Guarda tus códigos de respaldo</AlertTitle>
              <AlertDescription>
                Si pierdes tu celular, cada código te permite entrar una sola vez. Guárdalos en un
                lugar seguro: no se volverán a mostrar.
              </AlertDescription>
            </Alert>
            <ul className="grid grid-cols-2 gap-2 rounded-md bg-muted p-3 font-mono text-sm">
              {enrollment.backupCodes.map((code) => (
                <li key={code}>{code}</li>
              ))}
            </ul>
            <Button type="button" variant="outline" onClick={copyCodes}>
              {copied ? "Códigos copiados" : "Copiar códigos"}
            </Button>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4"
                checked={savedCodes}
                onChange={(event) => setSavedCodes(event.target.checked)}
              />
              Ya guardé mis códigos de respaldo.
            </label>
            <Button type="button" size="lg" disabled={!savedCodes} onClick={() => setStep(3)}>
              Continuar
            </Button>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={handleVerify} className="flex flex-col gap-4" noValidate>
            <div className="flex flex-col gap-2">
              <Label htmlFor="code">Código de 6 dígitos de tu aplicación</Label>
              <Input
                id="code"
                name="code"
                inputMode="numeric"
                pattern="[0-9 ]*"
                maxLength={7}
                autoComplete="one-time-code"
                placeholder="123456"
                autoFocus
                required
              />
            </div>
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Activando…" : "Activar"}
            </Button>
            <Button type="button" variant="link" onClick={() => setStep(2)}>
              Volver a ver el código QR
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

/** Extrae la clave (base32) del URI otpauth:// para ingresarla a mano. */
function secretFromUri(uri: string): string {
  try {
    return new URL(uri).searchParams.get("secret") ?? "";
  } catch {
    return "";
  }
}
