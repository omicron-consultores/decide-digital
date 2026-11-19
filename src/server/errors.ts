/**
 * Errores de dominio de Decide Digital (regla 9 de CLAUDE.md, spec 1.3).
 *
 * - `message` es un texto en español apto para mostrar al usuario: nunca lleva
 *   trazas, ids internos ni datos de otro cliente.
 * - `code` es estable y en inglés: lo usa el código (UI, logs, tests) para
 *   distinguir el tipo de error sin depender del texto.
 * - Un recurso de otro cliente responde SIEMPRE como `NotFoundError`, igual que
 *   uno que no existe, para no revelar su existencia (regla 8 de la spec 1.3).
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** No hay sesión válida (o falta el doble factor). */
export class UnauthenticatedError extends DomainError {
  readonly code = "UNAUTHENTICATED";
  constructor(message = "Tu sesión no es válida. Vuelve a ingresar.") {
    super(message);
  }
}

/** El usuario está autenticado pero no tiene una membresía activa en ningún cliente. */
export class NoMembershipError extends DomainError {
  readonly code = "NO_MEMBERSHIP";
  constructor(message = "Tu cuenta no tiene un rol asignado en ninguna organización.") {
    super(message);
  }
}

/** El usuario no tiene permiso para la acción (punto 1.4). */
export class ForbiddenError extends DomainError {
  readonly code = "FORBIDDEN";
  constructor(message = "No tienes permiso para realizar esta acción.") {
    super(message);
  }
}

/** El recurso no existe, o pertenece a otro cliente (respuesta idéntica). */
export class NotFoundError extends DomainError {
  readonly code = "NOT_FOUND";
  constructor(message = "El registro solicitado no existe.") {
    super(message);
  }
}

/** Los datos recibidos no son válidos (Zod u otras reglas de entrada). */
export class ValidationError extends DomainError {
  readonly code = "VALIDATION";
  /** Mensajes por campo, ej. `{ title: ["Es obligatorio"] }`. */
  readonly fieldErrors: Readonly<Record<string, string[]>>;

  constructor(
    message = "Revisa los datos ingresados.",
    fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.fieldErrors = fieldErrors;
  }
}

/** Cambio de estado no permitido por la máquina de estados del módulo. */
export class InvalidTransitionError extends DomainError {
  readonly code = "INVALID_TRANSITION";
  constructor(message = "Esta acción no está permitida en el estado actual del registro.") {
    super(message);
  }
}

/**
 * Se intentó escribir un dato con un `tenantId` distinto al del contexto.
 * Es un error de programación (nunca debería llegar desde la UI): por eso falla
 * en vez de corregir el dato en silencio.
 */
export class TenantMismatchError extends DomainError {
  readonly code = "TENANT_MISMATCH";
  constructor(message = "No se puede guardar un registro de otra organización.") {
    super(message);
  }
}
