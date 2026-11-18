import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/server/auth/session";

/**
 * Con `cacheComponents` (next.config.ts), leer la sesión fuera de <Suspense> está
 * prohibido salvo que el segmento declare que puede bloquear. Aquí bloquear es lo
 * que queremos: sin usuario verificado no se envía nada de la página, y la
 * redirección es un 307 real del servidor.
 */
export const instant = false;

/**
 * Layout de las pantallas internas. requireUser() es la barrera: sin sesión
 * válida y doble factor activado, no se renderiza nada de aquí.
 *
 * Ojo: un layout no se vuelve a ejecutar en cada navegación del lado del
 * cliente, así que cada página y Server Action interna comprueba también
 * (en 1.3, con getContext()).
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await requireUser();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3">
        <span className="font-semibold">Decide Digital</span>
        <SignOutButton />
      </header>
      <main className="flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
