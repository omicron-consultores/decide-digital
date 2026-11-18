import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/**
 * Cliente de Better Auth para componentes del navegador ("use client").
 * Habla con /api/auth/* en el mismo origen, por eso no necesita baseURL.
 */
export const authClient = createAuthClient({
  // Sin onTwoFactorRedirect: el formulario de ingreso decide a dónde ir cuando
  // la respuesta trae `twoFactorRedirect` (ver sign-in-form.tsx).
  plugins: [twoFactorClient()],
});
