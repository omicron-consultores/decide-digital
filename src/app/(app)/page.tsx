import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/server/auth/session";
import { getContext } from "@/server/context";

/** Lee la sesión en cada petición: puede bloquear (ver src/app/(app)/layout.tsx). */
export const instant = false;

/** Inicio provisional: saludo con cliente, unidad y rol (spec 1.2; contexto desde 1.3). */
export default async function HomePage() {
  // getContext() exige sesión + doble factor + membresía activa (si no, redirige).
  const ctx = await getContext();
  // Misma sesión ya leída por getContext() (memorizada por petición): no consulta de nuevo.
  const user = await requireUser();

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle className="text-xl">Bienvenido/a, {user.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <p>
          {ctx.tenant.name} · {ctx.membership.orgUnitName} · {ctx.membership.roleName}
        </p>
        <p className="text-sm text-muted-foreground">{ctx.membership.positionTitle}</p>
      </CardContent>
    </Card>
  );
}
