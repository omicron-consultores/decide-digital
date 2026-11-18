# Paso 05 — Contexto de cliente, aislamiento de datos y tests

**Punto del índice:** 1.3 (5%) · **Tiempo estimado:** 3–4 h · **Rama:** `feat/1-3-aislamiento` · **Spec:** `docs/specs/1-3-contexto-y-aislamiento.md`

## Qué vas a aprender

### El contexto (`ctx`)
Es una "ficha" que se arma al inicio de cada petición: quién es el usuario, a qué cliente pertenece, en qué unidad y con qué rol y permisos. Todo el código de negocio recibe esa ficha. Nunca se confía en un `tenantId` que venga del navegador: sale siempre de la membresía en la base de datos.

### `tenantDb(ctx)`: el filtro automático
Prisma permite **extender** el cliente (`$extends`) para interceptar cada consulta antes de enviarla. Lo usamos para añadir `tenantId = <cliente del usuario>` a todas las consultas de tablas de negocio. Así, aunque un desarrollador o una IA olvide filtrar, la consulta **no puede** salir del cliente. Es el patrón más importante del producto.

### Tests automáticos (Vitest)
Un test es código que usa tu código y comprueba el resultado. Estructura típica:
1. **Preparar** (dos clientes con datos),
2. **Actuar** (el usuario de A intenta leer datos de B),
3. **Comprobar** (el resultado está vacío).

Se ejecutan con `npm run test` en segundos, contra una base de datos **de prueba** separada (`decide_test`), para no tocar tus datos de desarrollo. Desde este punto, el aislamiento queda protegido para siempre: si algún cambio futuro lo rompe, los tests fallan.

### Reglas de ESLint como guardianes
Una regla `no-restricted-imports` hace que `npm run lint` falle si alguien importa el cliente de base de datos directamente en una pantalla. Convierte una convención en una barrera.

---

## 1. Preparación
No necesitas nada externo.

```bash
git checkout main && git pull
git checkout -b feat/1-3-aislamiento
docker compose up -d
```

## 2. Prompt para Claude Code (sesión nueva)

```
Lee CLAUDE.md y docs/specs/1-3-contexto-y-aislamiento.md completa. Tarea: implementar el punto 1.3 según esa spec.

Restricciones:
- tenantDb(ctx) con Prisma Client Extensions ($extends, componente query) de Prisma 7: consulta la documentación oficial de la versión instalada. Para update/delete/findUnique usa el filtro adicional en el where (Prisma admite campos no únicos junto al id en where únicos).
- Vitest: instálalo como dependencia de desarrollo (más lo mínimo que requiera para TypeScript y el alias @/). Base de prueba decide_test en el mismo contenedor Postgres; créala si no existe. Preparación con `prisma migrate deploy`, nunca `migrate reset`. Limpieza entre tests con TRUNCATE ... CASCADE.
- No crees modelos nuevos ni cambies el esquema.
- Reglas ESLint no-restricted-imports de las reglas 6 y 7 de la spec.
- Dependencias permitidas: vitest y lo estrictamente necesario para que funcione con TypeScript y alias. Nada más sin preguntar.

Antes de tocar archivos, muéstrame el plan y espera mi aprobación. Al terminar: lint, typecheck y test en verde; muéstrame la salida de `npm run test` y explícame en 5 líneas cómo funciona tenantDb y qué casos NO cubre. No marques el 1.3 en el índice; lo hago yo.
```

## 3. Qué revisar
- [ ] `tenant-db.ts`: la lista de modelos coincide con los que tienen `tenantId`; hay un test que lo comprueba.
- [ ] `create` con otro `tenantId` lanza error (no lo corrige en silencio).
- [ ] `getContext()` lee el cliente desde la membresía en base de datos, no desde parámetros.
- [ ] Los tests usan `decide_test`, no `decide` (mira `.env.test`).
- [ ] `npm run lint` falla si, a modo de prueba, importas `@/server/db` en `src/app/(app)/page.tsx` (pruébalo y luego deshaz).

## 4. Verificación
```bash
npm run test       # todos en verde
npm run lint
npm run typecheck
npm run dev        # el inicio sigue mostrando cliente, unidad y rol
```

## ✅ Criterio de hecho (1.3)
Tests de aislamiento en verde, guardianes de ESLint activos, PR fusionado. **1.3 → avance 26%.** Siguiente: 1.4 (autorización por permisos).
