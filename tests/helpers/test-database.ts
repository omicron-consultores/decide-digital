/** Nombre obligatorio de la base de prueba (spec 1.3, sección 6). */
export const TEST_DATABASE_NAME = "decide_test";

/**
 * Devuelve la DATABASE_URL de test y FALLA si no apunta a `decide_test`.
 * Barrera contra el peor error posible: vaciar con TRUNCATE la base de desarrollo.
 */
export function requireTestDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("Falta DATABASE_URL en .env.test.");
  }
  const databaseName = new URL(url).pathname.replace(/^\//, "");
  if (databaseName !== TEST_DATABASE_NAME) {
    throw new Error(
      `Los tests solo corren contra la base "${TEST_DATABASE_NAME}" y DATABASE_URL apunta a "${databaseName}". Revisa .env.test.`,
    );
  }
  return url;
}
