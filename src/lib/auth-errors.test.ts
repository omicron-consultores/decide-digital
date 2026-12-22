import { describe, expect, it } from "vitest";

import { GENERIC_SIGN_IN_ERROR, SERVER_ERROR, signInErrorMessage } from "./auth-errors";

describe("signInErrorMessage (spec 1.2, regla 9)", () => {
  it("credenciales incorrectas y correo inexistente dan el mismo mensaje genérico", () => {
    expect(signInErrorMessage({ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" })).toBe(
      GENERIC_SIGN_IN_ERROR,
    );
    expect(signInErrorMessage({ status: 400 })).toBe(GENERIC_SIGN_IN_ERROR);
    expect(signInErrorMessage({})).toBe(GENERIC_SIGN_IN_ERROR);
  });

  it("un error del servidor no se presenta como contraseña incorrecta", () => {
    expect(signInErrorMessage({ status: 500 })).toBe(SERVER_ERROR);
    expect(signInErrorMessage({ status: 503 })).toBe(SERVER_ERROR);
    expect(SERVER_ERROR).not.toBe(GENERIC_SIGN_IN_ERROR);
  });

  it("demasiados intentos tiene su propio mensaje", () => {
    expect(signInErrorMessage({ status: 429 })).toMatch(/Demasiados intentos/);
  });
});
