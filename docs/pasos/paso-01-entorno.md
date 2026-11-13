# Paso 01 — Preparar el entorno de desarrollo

**Punto del índice:** 0.2 (3%) · **Tiempo estimado:** 45–90 min · **Sistema:** Ubuntu

## Qué vas a instalar y para qué

| Herramienta | Para qué | ¿La conoces? |
|---|---|---|
| Git | Control de versiones | Sí |
| nvm + Node.js 24 LTS | Ejecutar la app; nvm permite tener varias versiones de Node | Probablemente |
| Docker Engine + Compose | Levantar Postgres, almacenamiento de archivos y correo de prueba sin instalarlos en tu sistema | **Nueva** |
| Claude Code | Agente de IA que trabaja dentro del repositorio | **Nueva** |
| Extensiones de VS Code | Ayuda al editar Prisma, Tailwind, Docker | Parcial |

### Concepto clave: ¿qué es Docker?

Un **contenedor** es un programa empaquetado con todo lo que necesita para correr (sistema base, librerías, configuración). En vez de instalar PostgreSQL en tu Ubuntu, ejecutas un contenedor de PostgreSQL: se levanta en segundos, no ensucia tu sistema y es idéntico en cualquier máquina. **Docker Compose** permite describir varios contenedores en un archivo (`compose.yml`) y levantarlos juntos con un comando. Esto es lo que después nos permitirá instalar Decide Digital en los servidores de ENDE Andina.

---

## 1. Git

```bash
git --version
git config --global user.name "Kurt Guardia"
git config --global user.email "tu-correo-de-github"
```

**Verificación:** `git config --global --list` muestra tu nombre y correo.

## 2. Node.js 24 LTS con nvm

Si ya tienes Node instalado con otro método, revisa la versión (`node -v`). Si no es 24.x, usa nvm:

1. Copia el comando de instalación de la sección *Installing and Updating* de https://github.com/nvm-sh/nvm (tiene la forma `curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/vX.Y.Z/install.sh | bash`).
2. Cierra y vuelve a abrir la terminal.
3. Instala y fija Node 24:

```bash
nvm install 24
nvm alias default 24
node -v   # debe mostrar v24.x.x
npm -v
```

## 3. Docker Engine y Docker Compose

Para desarrollo, el script oficial de conveniencia es lo más rápido:

```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER    # para usar docker sin sudo
```

**Cierra sesión en Ubuntu y vuelve a entrar** (para que se aplique el grupo `docker`). Luego:

```bash
docker run hello-world      # debe imprimir "Hello from Docker!"
docker compose version      # debe mostrar Docker Compose version v2.x
```

> Alternativa con interfaz gráfica: Docker Desktop para Linux. No es necesaria.

## 4. Claude Code

> **Forma principal de trabajo: la pestaña Code de la app de Claude** (sesión local sobre la carpeta del repositorio). No necesita instalar nada más. La versión de terminal (abajo) es **opcional**: útil como respaldo o para comandos rápidos.

Requiere una cuenta Claude Pro, Max, Team o Enterprise.

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

Abre una terminal nueva y verifica:

```bash
claude --version   # imprime un número de versión
claude doctor      # diagnóstico de la instalación
```

Primer inicio de sesión: ejecuta `claude` en cualquier carpeta y sigue las instrucciones del navegador. Sal con `/exit`.

### Cómo se usa (lo básico)

- Se ejecuta **dentro de la carpeta del proyecto**: `cd decide-digital && claude`.
- Lee automáticamente el `CLAUDE.md` de la raíz: ahí están nuestras reglas.
- Le pides tareas en lenguaje natural; te muestra los cambios y pide permiso antes de editar archivos o ejecutar comandos.
- **Modo plan:** antes de una tarea grande, pídele que primero proponga un plan sin tocar archivos. Revísalo y luego aprueba.
- `/clear` limpia el contexto entre tareas distintas (recomendado: una tarea del índice por sesión).
- También existe la extensión de VS Code de Claude Code, si prefieres trabajar desde el editor.

## 5. Extensiones de VS Code

- **Prisma** (Prisma) — resaltado y formato de `schema.prisma`.
- **ESLint** (Microsoft).
- **Tailwind CSS IntelliSense** (Tailwind Labs).
- **Container Tools / Docker** (Microsoft) — ver contenedores.
- **Claude Code** (Anthropic) — opcional.

## ✅ Criterio de hecho (0.2)

Estos cuatro comandos responden sin error:

```bash
node -v                  # v24.x
docker run hello-world
docker compose version
```

y la pestaña **Code** de la app de Claude abre una sesión local sobre la carpeta `decide-digital`.

Cuando pasen, avísame en el chat y marcamos **0.2 → avance 7%**.

## Si algo falla

Copia el mensaje de error completo en el chat del proyecto. Errores típicos:
- `permission denied ... docker.sock` → no cerraste sesión tras `usermod`.
- `claude: command not found` → abre una terminal nueva; si persiste, `~/.local/bin` no está en tu `PATH`.
