import { fileURLToPath } from "node:url";

import { parse } from "dotenv";
import { readFileSync } from "node:fs";
import { defineConfig } from "vitest/config";

/**
 * Configuración de Vitest (spec 1.3, sección 6).
 *
 * - Variables de entorno: SOLO las de `.env.test` (base `decide_test`), nunca `.env`.
 * - Los archivos de test corren uno tras otro (`fileParallelism: false`): todos
 *   comparten la misma base de prueba y se vacía con TRUNCATE antes de cada test.
 */
const root = fileURLToPath(new URL(".", import.meta.url));

function loadTestEnv(): Record<string, string> {
  try {
    return parse(readFileSync(`${root}.env.test`));
  } catch {
    throw new Error(
      "Falta el archivo .env.test con DATABASE_URL apuntando a la base decide_test (ver .env.example).",
    );
  }
}

export default defineConfig({
  resolve: {
    alias: {
      // Mismo alias que tsconfig.json ("@/*" → "src/*"), sin dependencias extra.
      "@/": `${root}src/`,
      // `server-only` lanza error fuera del entorno de React Server Components.
      // En tests (Node puro) lo reemplazamos por un módulo vacío.
      "server-only": `${root}tests/helpers/server-only-stub.ts`,
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    exclude: ["tests/e2e/**", "node_modules/**"],
    env: loadTestEnv(),
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup.ts"],
    fileParallelism: false,
    // La primera conexión y `migrate deploy` pueden tardar unos segundos.
    hookTimeout: 60_000,
  },
});
