# Paso 08 — Staging online e integración continua

**Punto del índice:** 1.6 (2%) · **Tiempo estimado:** 2–3 h (la mitad son cuentas y configuración) · **Rama:** `feat/1-6-staging` · **Spec:** `docs/specs/1-6-staging-y-ci.md`

## Qué vas a aprender

### CI: integración continua
Cada vez que subes código, una máquina de GitHub (un *runner*) descarga el repositorio, instala todo, levanta un PostgreSQL temporal y ejecuta lint, typecheck y tests. El resultado aparece como ✓ o ✗ en el PR. Es tu red de seguridad: aunque olvides correr los tests, GitHub no.

### CD: despliegue
El paso siguiente: si todo pasa, la misma máquina aplica las migraciones a la base de staging y publica la app en Netlify. Lo hacemos **a pedido** (un botón) porque el plan gratuito de Netlify limita los despliegues.

### Dos cadenas de conexión
Una app en funciones *serverless* abre muchas conexiones cortas. El **Transaction pooler** de Supabase las agrupa para no saturar la base: la app usa esa cadena (puerto 6543). Las **migraciones** necesitan una sesión estable: usan el **Session pooler** (puerto 5432). La "Direct connection" de Supabase no sirve aquí: en el plan gratuito solo funciona por IPv6, y las máquinas de GitHub no tienen IPv6.

### Secretos
Hay **dos lugares** porque hay **dos programas distintos** que necesitan claves:

| Quién las usa | Qué necesita | Dónde se guardan |
|---|---|---|
| **El workflow de GitHub** (la máquina que prueba, migra y publica) | Permiso para publicar en Netlify (token + Site ID) y acceso a la base para migrar | **GitHub → repositorio → Settings → Secrets and variables → Actions** |
| **La app ya publicada** (corre en Netlify) | Conectarse a la base y firmar sesiones | **Netlify → sitio → Project configuration → Environment variables** |

Nunca en el código.

---

## 1. Cuentas y configuración externa (tú, en el navegador)

### 1.1 Supabase (base de datos de staging)
1. Usa (o crea) una organización de Supabase con el correo de Omicrón, separada de proyectos personales.
2. Nuevo proyecto:
   - **Project name:** `Decide Digital Staging` (texto libre; el sufijo distingue este ambiente de futuros proyectos).
   - **Database password:** *Generate a password* y guárdala en tu gestor de contraseñas. Si contiene símbolos como `@`, `#`, `/` o `:`, habrá que codificarlos en la cadena de conexión.
   - **Region:** **East US (Ohio) — us-east-2**, la misma región donde Netlify ejecuta sus funciones por defecto. Lo que importa es la distancia **app ↔ base**, no usuario ↔ base.
   - **Data access:** **desmarca "Enable Data API"**. No usamos la API REST de Supabase; dejarla activa expondría las tablas que crea Prisma. "Enable RLS" puede quedar desmarcado (la app se conecta con el usuario dueño de la base y ya filtra por cliente).
   - No conectes GitHub. *Advanced configuration*: por defecto.
3. Botón **Connect** del proyecto → copia y guarda (nunca en un archivo del repo), reemplazando `[YOUR-PASSWORD]`:
   - **Transaction pooler** (puerto **6543**) → será `DATABASE_URL` en Netlify;
   - **Session pooler** (puerto **5432**) → será `STAGING_DIRECT_URL` en GitHub y la que usarás para el seed.
4. Recuerda: si el proyecto queda ~7 días sin uso, Supabase lo **pausa**. Antes de una demo, entra al panel y pulsa *Restore/Resume*.

### 1.2 Netlify (sitio de staging)
1. Crea una **cuenta nueva** de Netlify con el correo de Omicrón (separada de la de CSSquash).
2. Crea un sitio **sin conectar Git**: *Add new project → Deploy manually* (o con la CLI). Nombre sugerido: `decide-digital-staging`.
3. Copia el **Site ID** (*Project configuration → General → Project details*).
4. Crea un **token personal**: *User settings → Applications → Personal access tokens* → guárdalo.
5. En *Project configuration → Environment variables*, crea:
   - `DATABASE_URL` = cadena **Transaction pooler** de Supabase (puerto 6543)
   - `BETTER_AUTH_SECRET` = resultado de `openssl rand -base64 32` (uno **nuevo**, no el de tu `.env`)
   - `BETTER_AUTH_URL` = `https://decide-digital-staging.netlify.app` (o la URL que te haya dado)

### 1.3 Secretos del workflow en GitHub
En **GitHub**, dentro del **repositorio** `decide-digital` (no en Netlify): pestaña **Settings** → menú izquierdo **Secrets and variables → Actions** → botón **New repository secret**. Crea uno por fila:

| Nombre | Valor |
|---|---|
| `NETLIFY_AUTH_TOKEN` | token de 1.2.4 |
| `NETLIFY_SITE_ID` | Site ID de 1.2.3 |
| `STAGING_DIRECT_URL` | cadena **Session pooler** de Supabase (puerto 5432) |

## 2. Preparación local

```bash
git checkout main && git pull
git checkout -b feat/1-6-staging
```

## 3. Prompt para Claude Code (sesión nueva)

```
Lee CLAUDE.md y docs/specs/1-6-staging-y-ci.md completa. Tarea: implementar el punto 1.6 según esa spec.

Contexto: ya creé el sitio en Netlify (sin Git), el proyecto en Supabase (solo su PostgreSQL) y los secretos de GitHub NETLIFY_AUTH_TOKEN, NETLIFY_SITE_ID y STAGING_DIRECT_URL. Las variables DATABASE_URL, BETTER_AUTH_SECRET y BETTER_AUTH_URL ya están en Netlify.

Restricciones:
- Workflows .github/workflows/ci.yml y .github/workflows/deploy-staging.yml según las reglas 4 y 5. Tests en CI con un servicio postgres:17 y la misma preparación que usa Vitest localmente (decide_test, migrate deploy).
- Consulta la documentación oficial actual de Netlify para Next.js 16 (adaptador, cacheComponents, proxy.ts) y de Netlify CLI (netlify deploy --build --prod con token y site id). Si algo de la app no es compatible, avísame antes de cambiar su configuración.
- netlify.toml con el encabezado X-Robots-Tag: noindex.
- Revisa prisma.config.ts: las migraciones de staging deben usar la conexión directa; explícame cómo lo resuelves sin romper el desarrollo local.
- No pongas ningún secreto en archivos del repositorio.
- Propón el texto de D-016 (reemplaza D-010) y el nuevo criterio del 1.6 para el índice; espera mi aprobación antes de escribirlos.
- Sin dependencias de la app nuevas (netlify-cli puede usarse con npx en el workflow).

Antes de tocar archivos, muéstrame el plan y espera mi aprobación. Al terminar: lint, typecheck y test locales en verde; commit, push de la rama y enlace del PR. NO marques el 1.6 todavía: primero verifico el CI en el PR y el despliegue.
```

## 4. Verificación

1. **CI:** abre el PR en GitHub. Abajo verás el check "CI" ejecutándose → debe terminar en ✓. Haz clic en *Details* para ver cada paso (instalar, lint, typecheck, tests).
2. **Prueba de sabotaje del CI:** en la rama, rompe un test a propósito (cambia un `expect`), haz push → el check debe ponerse en ✗. Deshaz y vuelve a hacer push → ✓.
3. Fusiona el PR.
4. **Seed de staging** (una sola vez, desde tu terminal, en la raíz del repo):

```bash
DATABASE_URL="<cadena Session pooler de Supabase>" SEED_DEV_USERS="true" SEED_DEV_PASSWORD="<contraseña fuerte, distinta a la local>" npx prisma db seed
```

   > Si el workflow aún no aplicó las migraciones, ejecuta antes `DATABASE_URL="<Session pooler>" npx prisma migrate deploy` con la misma cadena.

5. **Despliegue:** GitHub → *Actions → deploy-staging → Run workflow* (rama `main`). Espera el ✓.
6. **App online:** abre la URL de staging en el celular y en la computadora. Ingresa con `gg@ende-andina.demo.local`, configura el doble factor, mira el inicio, sal.
7. **noindex:** en el navegador, herramientas de desarrollador → Red → la primera petición → encabezados de respuesta → debe aparecer `x-robots-tag: noindex`.

## ✅ Criterio de hecho (1.6)
CI en verde en el PR, despliegue a pedido funcionando y recorrido de ingreso completo en la URL de staging. **1.6 → avance 35% = Hito A.** Comparte la URL con Gastón.
