import { redirect } from "next/navigation";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveMembership } from "@/server/auth/membership";
import { requireUser } from "@/server/auth/session";

/** Lee la sesión en cada petición: puede bloquear (ver src/app/(app)/layout.tsx). */
export const instant = false;

/** Inicio provisional (spec 1.2): saludo con cliente, unidad y rol. */
export default async function HomePage() {
  const user = await requireUser();
  const membership = await getActiveMembership(user.id);
  if (!membership) redirect("/sin-acceso");

  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <CardTitle className="text-xl">Bienvenido/a, {user.name}</CardTitle>
      </CardHeader>
      <CardContent>
        <p>
          {membership.tenant.name} · {membership.orgUnit.name} · {membership.role.name}
        </p>
        <p className="text-sm text-muted-foreground">{membership.positionTitle}</p>
      </CardContent>
    </Card>
  );
}
