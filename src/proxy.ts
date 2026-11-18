import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Redirección RÁPIDA a /ingresar cuando no hay cookie de sesión.
 *
 * NO es la barrera de seguridad: solo mira si la cookie existe, no si es válida
 * ni si el doble factor está activo. La comprobación real la hace requireUser()
 * en el servidor (src/server/auth/session.ts) en cada página interna.
 */
export function proxy(request: NextRequest): NextResponse {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/ingresar", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Todo menos: rutas de Better Auth, pantallas de ingreso, archivos estáticos.
  // /configurar-doble-factor y /sin-acceso SÍ pasan por aquí (requieren sesión).
  matcher: ["/((?!api/auth|ingresar|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
