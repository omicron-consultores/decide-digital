/**
 * Limpieza de datos sensibles antes de guardar `before`/`after` (spec 1.5, regla 5).
 *
 * Una clave es sensible si (sin distinguir mayúsculas):
 * - contiene `password`, `secret`, `token` o `hash` en cualquier parte; o
 * - termina en la palabra `key` dentro de un nombre compuesto (`apiKey`,
 *   `api_key`, `privateKey`, `APIKey`).
 *
 * `key` solo, o al inicio (`key`, `keyResultId`), NO es sensible: es la clave
 * natural de `TenantSetting`/`Role` y la referencia a resultados clave (F3).
 *
 * Se recorre todo el valor (objetos y arrays anidados). No modifica la entrada.
 */
const SENSITIVE_FRAGMENTS = ["password", "secret", "token", "hash"] as const;

export function isSensitiveKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (SENSITIVE_FRAGMENTS.some((fragment) => lower.includes(fragment))) return true;

  const words = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2") // apiKey → api Key
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2") // APIKey → API Key
    .split(/[\s_.\-]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
  return words.length > 1 && words[words.length - 1] === "key";
}

export function stripSensitive<T>(value: T): T {
  return strip(value) as T;
}

function strip(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(strip);
  if (value !== null && typeof value === "object" && !(value instanceof Date)) {
    const result: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value)) {
      if (isSensitiveKey(key)) continue;
      result[key] = strip(inner);
    }
    return result;
  }
  return value;
}
