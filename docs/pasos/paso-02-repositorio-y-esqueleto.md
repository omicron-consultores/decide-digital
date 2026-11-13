# Paso 02 — Repositorio y esqueleto de la aplicación

**Punto del índice:** 0.3 (3%) · **Tiempo estimado:** 1–2 h · **Requiere:** Paso 01 completo

## Qué vas a aprender

- Crear la estructura base de Next.js con las opciones correctas.
- Levantar servicios con Docker Compose: **PostgreSQL** (base de datos), **SeaweedFS** (almacenamiento de archivos compatible con S3) y **Mailpit** (bandeja de correo falsa: los correos que envía la app se ven en el navegador y nunca salen a internet).
- Separar configuración secreta (`.env`) de la pública (`.env.example`).

> **Por qué SeaweedFS y no MinIO:** MinIO dejó de publicar imágenes Docker de su edición comunitaria en octubre de 2025 y archivó su repositorio en abril de 2026. SeaweedFS es una alternativa abierta y mantenida. Para la app da igual: habla el mismo "idioma" (API S3).

---

> **Punto de partida:** la carpeta `decide-digital` ya existe con `CLAUDE.md`, `docs/` y `tenants/`. Trabajas desde la **pestaña Code de la app de Claude**, en una sesión **local** sobre esa carpeta.

## 1. Abrir la sesión de Claude Code

1. App de Claude → pestaña **Code** → nueva sesión.
2. Entorno: **Local** (tu computadora). Una sesión en la nube no puede usar tu Docker ni tus puertos.
3. Carpeta: la raíz `decide-digital`.
4. Modo de permisos: **pedir permiso** (el predeterminado). Así ves y apruebas cada cambio y cada comando mientras aprendes.
5. Prueba de arranque. Escribe:

> Lee CLAUDE.md y resume en 5 líneas qué es este proyecto y las reglas no negociables que vas a seguir. No modifiques nada.

Si el resumen menciona el aislamiento por cliente, la autorización en servidor y la regla de que `src/` no importa de `tenants/`, está leyendo bien las instrucciones.

## 2. Crear la app Next.js dentro de la carpeta existente

`create-next-app` se niega a trabajar en una carpeta con archivos que no reconoce (como `CLAUDE.md` o `tenants/`). Por eso se crea en una carpeta temporal y se mueve. Pídeselo a Claude Code:

> Tarea: punto 0.3, parte 1. Inicializa git en esta carpeta si no está inicializado. Crea una app Next.js con `npx create-next-app@latest` en una carpeta temporal `_tmp-next` con estas opciones: TypeScript, ESLint, Tailwind CSS, carpeta `src/`, App Router, Turbopack, alias `@/*` por defecto, npm. Luego mueve todo su contenido (incluidos archivos ocultos como `.gitignore`) a la raíz sin sobrescribir `CLAUDE.md`, `docs/` ni `tenants/`, y borra `_tmp-next`. Si el README generado choca con algo, conserva el generado como `README.md`. Verifica que `npm run dev` arranca. Explícame qué creó y para qué sirve cada archivo de configuración.

Revisa lo que propone, aprueba, y abre http://localhost:3000.

## 3. Crear el repositorio en GitHub y conectarlo

1. En GitHub, organización de Omicrón: **New repository** → `decide-digital` · **Private** · **sin** README, `.gitignore` ni licencia (ya los tienes en local).
2. Copia la URL SSH del repositorio (`git@github.com:<org>/decide-digital.git`).
3. Pídele a Claude Code:

> Agrega como remoto `origin` esta URL: <pega la URL>. Todavía no hagas commit ni push; lo haremos al final del paso.

> Si `git push` más adelante falla por permisos, tu clave SSH no está registrada en GitHub. Pega el error en el chat del proyecto y lo resolvemos.

## 4. Servicios de desarrollo con Docker Compose

Crea `compose.yml` en la raíz:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_USER: decide
      POSTGRES_PASSWORD: decide
      POSTGRES_DB: decide
    ports:
      - "5432:5432"
    volumes:
      - db-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U decide"]
      interval: 5s
      retries: 10

  storage:
    image: chrislusf/seaweedfs
    command: "server -dir=/data -s3 -s3.port=8333"
    ports:
      - "8333:8333"
    volumes:
      - storage-data:/data

  mail:
    image: axllent/mailpit
    ports:
      - "1025:1025"   # SMTP (la app envía aquí)
      - "8025:8025"   # interfaz web para ver los correos

volumes:
  db-data:
  storage-data:
```

Levanta y verifica:

```bash
docker compose up -d
docker compose ps          # los tres servicios en estado "running" (db "healthy")
```

- Mailpit: abre http://localhost:8025 (bandeja vacía).
- PostgreSQL: `docker compose exec db psql -U decide -c "select version();"`
- SeaweedFS: `curl -s http://localhost:8333` responde (aunque sea con un XML de error: significa que el servicio S3 está escuchando).

> Si el contenedor `storage` no arranca, ejecuta `docker compose logs storage` y pega el error en el chat; la sintaxis del comando de SeaweedFS puede variar entre versiones.

## 5. Variables de entorno

Crea `.env.example` (este **sí** se commitea; sin secretos reales):

```bash
# Base de datos
DATABASE_URL="postgresql://decide:decide@localhost:5432/decide"

# Autenticación (Better Auth) — generar secreto con: openssl rand -base64 32
BETTER_AUTH_SECRET=""
BETTER_AUTH_URL="http://localhost:3000"

# Almacenamiento de archivos (S3-compatible)
STORAGE_DRIVER="s3"
S3_ENDPOINT="http://localhost:8333"
S3_REGION="us-east-1"
S3_BUCKET="decide-dev"
S3_ACCESS_KEY_ID="dev"
S3_SECRET_ACCESS_KEY="dev"
S3_FORCE_PATH_STYLE="true"

# Correo
MAIL_DRIVER="smtp"
SMTP_HOST="localhost"
SMTP_PORT="1025"
MAIL_FROM="Decide Digital <no-reply@decide.local>"
```

Copia a `.env` (este **no** se commitea) y genera el secreto:

```bash
cp .env.example .env
openssl rand -base64 32    # pega el resultado en BETTER_AUTH_SECRET dentro de .env
```

Comprueba que `.gitignore` incluye `.env` (Next.js suele incluir `.env*`; asegúrate de que `.env.example` **no** quede ignorado: agrega la línea `!.env.example`).

## 6. Scripts útiles (con Claude Code)

Aquí usas Claude Code por primera vez. En la raíz del repo:

```bash
claude
```

Pídele:

> Lee CLAUDE.md. Agrega a package.json los scripts `typecheck` (tsc --noEmit) y deja preparados `test` y `test:e2e` como placeholders que digan "pendiente" (los configuraremos en el punto 1.1). Activa `strict: true` en tsconfig si no lo está. No instales nada más. Explícame cada cambio.

Revisa el cambio que propone antes de aceptarlo.

## 7. Primer commit y protección de la rama

```bash
git add .
git status        # confirma que .env NO aparece
git commit -m "chore: esqueleto Next.js, servicios de desarrollo y documentación base"
git push origin main
```

En GitHub → **Settings → Rules → Rulesets** (o **Branches**), crea una regla para `main`: exigir pull request antes de fusionar. Desde ahora, cada punto del índice se trabaja en una rama (`feat/1-1-base-de-datos`) y se fusiona con PR.

> Si eres el único desarrollador, puedes permitir que tú mismo apruebes tus PR. Lo importante es el hábito: cada cambio queda revisado y documentado.

## ✅ Criterio de hecho (0.3)

- [ ] `npm run dev` muestra la app en http://localhost:3000.
- [ ] `docker compose ps` muestra `db`, `storage` y `mail` en ejecución.
- [ ] Mailpit abre en http://localhost:8025.
- [ ] `CLAUDE.md` y `docs/` están en el repositorio.
- [ ] `.env` no está en el repositorio; `.env.example` sí.
- [ ] Primer commit en `main` en GitHub.

Cuando esté listo: **0.3 → avance 10%**. Siguiente: `paso-03-base-de-datos.md`.
