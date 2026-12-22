/**
 * Traduce los errores de Better Auth (en inglés) a mensajes en español.
 *
 * Regla 9 de la spec 1.2: en el ingreso, el mensaje es siempre genérico para no
 * revelar si un correo existe.
 */
interface AuthClientError {
  code?: string | undefined;
  status?: number | undefined;
}

export const GENERIC_SIGN_IN_ERROR = "Correo o contraseña incorrectos.";
export const SERVER_ERROR =
  "No pudimos completar el ingreso por un problema del sistema. Inténtalo de nuevo en unos minutos; si persiste, avisa al administrador.";
const TOO_MANY_REQUESTS = "Demasiados intentos. Espera un minuto e inténtalo de nuevo.";

/**
 * Un error 5xx es un fallo del servidor (p. ej. sin conexión a la base), no de
 * credenciales: decir "contraseña incorrecta" haría buscar el problema donde no
 * está. No revela si un correo existe, porque ocurre con cualquier correo.
 */
function isServerError(error: AuthClientError): boolean {
  return error.status !== undefined && error.status >= 500;
}

export function signInErrorMessage(error: AuthClientError): string {
  if (error.status === 429) return TOO_MANY_REQUESTS;
  if (isServerError(error)) return SERVER_ERROR;
  return GENERIC_SIGN_IN_ERROR;
}

export function twoFactorErrorMessage(error: AuthClientError): string {
  switch (error.code) {
    case "ACCOUNT_TEMPORARILY_LOCKED":
      return "Demasiados códigos incorrectos. Tu cuenta quedó bloqueada temporalmente; inténtalo más tarde.";
    case "INVALID_TWO_FACTOR_COOKIE":
      return "Tu intento de ingreso expiró. Vuelve a ingresar tu correo y contraseña.";
    case "INVALID_CODE":
    case "INVALID_BACKUP_CODE":
      return "El código no es válido. Revisa e inténtalo de nuevo.";
    case "INVALID_PASSWORD":
      return "La contraseña no es correcta.";
    case "TOTP_ALREADY_ENABLED":
      return "El doble factor ya está activado en tu cuenta.";
  }
  if (error.status === 429) return TOO_MANY_REQUESTS;
  return "No se pudo completar la operación. Inténtalo de nuevo.";
}
