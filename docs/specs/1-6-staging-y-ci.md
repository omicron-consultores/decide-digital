# Spec 1.6 — Staging online e integración continua

| Campo | Valor |
|---|---|
| Punto del índice | 1.6 (2%) |
| Estado | Hecho (2026-12-22) |
| Depende de | 1.1–1.5 |

## 1. Objetivo
1. **Integración continua (CI):** en cada push y en cada PR, GitHub ejecuta lint, typecheck y tests automáticamente. Nada roto entra a `main` sin que se note.
2. **Staging online:** la app publicada en internet con **datos ficticios**, para mostrarla a Gastón y validar que funciona fuera de tu computadora.

## 2. Restricción descubierta (cambia D-010)
- Vercel (plan gratuito) y Netlify (planes Free y Personal) **no conectan repositorios privados de organizaciones de GitHub**; lo incluyen solo en sus planes Pro (~USD 20/mes).
- El plan Free de Netlify funciona con **créditos**: 300 por mes, y **cada despliegue a producción consume 15** (máximo ~20 despliegues al mes, menos el uso). Al agotarse, **se pausan todos los proyectos de la cuenta**.

**Solución sin costo (decidida por Kurt: no se paga Netlify ni otro servicio):** GitHub Actions compila y publica en Netlify con su CLI (sin conectar el repositorio a Netlify), en una **cuenta de Netlify separada** solo para Decide Digital, y el despliegue se hace **a pedido** (botón) y al crear una etiqueta de versión, no en cada push. El repositorio sigue **privado**.

## 3. Reglas
1. **Cuenta separada** de Netlify (y de Supabase) para Decide Digital, idealmente con el correo de Omicrón. Si se agotan los créditos de Netlify, no se pausan otros sitios (CSSquash, demo anterior).
2. **Base de datos de staging:** Supabase, plan gratuito (solo se usa su PostgreSQL; ni Supabase Auth ni Supabase Storage). Región **East US (Ohio), us-east-2**, la región por defecto de las funciones de Netlify. **Data API de Supabase desactivada** (no se usa y expondría las tablas). El plan gratuito **pausa el proyecto tras ~7 días sin uso**: Kurt lo reanuda a mano desde el panel antes de una demo.
3. **Dos cadenas de conexión de Supabase** (*Connect* en el panel del proyecto):
   - `DATABASE_URL` → **Transaction pooler** (puerto 6543), para la app en ejecución en funciones serverless;
   - `STAGING_DIRECT_URL` → **Session pooler** (puerto 5432 en el host del pooler), solo para migraciones y seed. **No** se usa la "Direct connection": en el plan gratuito es solo IPv6 y los runners de GitHub Actions no tienen IPv6.
   - Verificar en la documentación actual de Prisma 7 + `@prisma/adapter-pg` si el Transaction pooler requiere algún parámetro adicional en la cadena.
4. **Workflow `ci.yml`** (en cada push y PR a cualquier rama): Node 24, `npm ci`, un PostgreSQL 17 de servicio para los tests, `lint`, `typecheck`, `test`.
5. **Workflow `deploy-staging.yml`** (manual con `workflow_dispatch` y al publicar una etiqueta `v*`): repite las comprobaciones de CI; si pasan, `prisma migrate deploy` contra staging (`STAGING_DIRECT_URL`) y luego `netlify deploy --prod --context production` (la CLI v27 compila por defecto; `--build` ya no existe). Si algo falla, no se publica.
6. **Secretos** solo en GitHub (Settings → Secrets) y en las variables de entorno del sitio en Netlify. Nunca en el repositorio.
7. **Variables de la app en Netlify:** `DATABASE_URL` (pooled), `BETTER_AUTH_SECRET` (distinto al de desarrollo), `BETTER_AUTH_URL` (URL pública de staging). El correo y el almacenamiento no se usan todavía.
8. **Seed de staging:** se ejecuta **una vez, a mano**, desde la computadora de Kurt contra la cadena Session pooler, con una `SEED_DEV_PASSWORD` **distinta y fuerte**. Nunca desde el workflow.
9. **Staging no se indexa:** encabezado `X-Robots-Tag: noindex` en `netlify.toml` (archivos estáticos) y en `headers()` de `next.config.ts`, porque Netlify no aplica los encabezados de `netlify.toml` a las páginas generadas en el servidor. Se aplica en todos los ambientes: ninguna instancia de Decide Digital debe indexarse.
10. **Next.js 16 en Netlify:** verificar en la documentación de Netlify que `cacheComponents` y `proxy.ts` están soportados. Si algo no lo está, **informar antes de cambiar la configuración de la app**.
11. **Decisión D-016** reemplaza a D-010 (Kurt aprueba el texto): staging en Netlify Free vía GitHub Actions + PostgreSQL de Supabase Free; despliegue a pedido; repositorio privado; sin servicios pagos.
12. El criterio del punto 1.6 en `00-indice-avance.md` se actualiza a: "CI en cada push; publicación en staging con un clic o con etiqueta de versión".

## 4. Criterios de aceptación
- [x] Un PR muestra en GitHub el check de CI en verde (y en rojo si se rompe un test). *PR #5: run #2 en rojo, #4 en verde.*
- [x] El botón "Run workflow" de `deploy-staging` publica la app. *Run #1 (2026-12-22): CI, 4 migraciones y publicación.*
- [x] En la URL de staging se puede ingresar con un usuario de prueba, configurar el doble factor, ver el inicio y salir. *Probado por Kurt con `gg@ende-andina.demo.local` tras el seed manual.*
- [x] La respuesta de staging incluye `X-Robots-Tag: noindex`.
- [x] Ningún secreto en el repositorio (`git grep` de las cadenas de Supabase y del secreto no encuentra nada).
- [x] D-016 registrada y criterio del índice actualizado.

## 5. Fuera de alcance
Dominio propio · almacenamiento de archivos y correo en staging (llegan con 2.2 y 3.1) · imagen Docker de producción (F4.3) · ambientes de vista previa por PR.
