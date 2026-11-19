import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// ---------------------------------------------------------------------------
// Guardianes de arquitectura (spec 1.3, reglas 6 y 7).
// Convierten convenciones de CLAUDE.md en errores de `npm run lint`.
// ---------------------------------------------------------------------------

/** Regla 6: el cliente Prisma base solo se usa en las piezas de sistema. */
const BASE_DB_IMPORT = {
  group: ["@/server/db", "**/server/db", "./db", "../db"],
  message:
    "No importes el cliente Prisma base. Usa tenantDb(ctx) de @/server/tenant-db (CLAUDE.md, regla 1; spec 1.3, regla 6).",
};

/** Regla 7 (CLAUDE.md, regla 10): el producto no conoce a ningún cliente concreto. */
const TENANTS_IMPORT = {
  group: ["**/tenants", "**/tenants/**", "@/../tenants/**"],
  message:
    "src/ no puede importar de tenants/: lo específico de un cliente es configuración (CLAUDE.md, regla 10).",
};

/** Archivos que SÍ pueden importar el cliente base (spec 1.3, regla 6). */
const BASE_DB_ALLOWED = [
  "src/server/db.ts",
  "src/server/tenant-db.ts",
  "src/server/auth/**",
  "src/server/tenant-pack/**",
  "src/server/audit/**",
  "prisma/seed.ts",
  // Tests: preparan datos de varios clientes y verifican que el otro cliente no cambió.
  "tests/**",
  "**/*.test.ts",
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx,js,jsx,mts}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [BASE_DB_IMPORT, TENANTS_IMPORT] }],
    },
  },
  {
    // Fuera de src/ (prisma/, scripts, tests) solo aplica la regla del cliente base.
    files: ["**/*.{ts,tsx,js,jsx,mts}"],
    ignores: ["src/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [BASE_DB_IMPORT] }],
    },
  },
  {
    // Excepciones de la regla 6: aquí solo sigue vigente la regla de tenants/
    // (el seed sí importa tenants/: es justamente quien aplica los paquetes).
    files: BASE_DB_ALLOWED,
    rules: {
      "no-restricted-imports": "off",
    },
  },
  {
    files: BASE_DB_ALLOWED.filter((pattern) => pattern.startsWith("src/")),
    rules: {
      "no-restricted-imports": ["error", { patterns: [TENANTS_IMPORT] }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Cliente Prisma generado (no se edita ni se lintea).
    "src/generated/**",
  ]),
]);

export default eslintConfig;
