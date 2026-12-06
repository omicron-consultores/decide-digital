# Guía — Cómo ejecutar y revisar los tests

Esta guía vale para todos los puntos del índice. El objetivo no es leer cada línea de test, sino **confirmar que los tests prueban las reglas correctas y que de verdad fallarían si la regla se rompe**.

## 1. Ejecutar

| Comando | Para qué |
|---|---|
| `npm run test` | Todos los tests, una vez (lo que usas antes de cada commit) |
| `npm run test:watch` | Modo vigilancia: vuelve a ejecutar al guardar archivos. Útil mientras se trabaja |
| `npx vitest run src/server/authz` | Solo los tests de una carpeta |
| `npx vitest run -t "segregación"` | Solo los tests cuyo nombre contiene ese texto |

Requisito: Docker levantado (`docker compose up -d`), porque los tests de integración usan la base `decide_test`.

## 2. Leer la salida

```
 ✓ src/server/authz/can.test.ts (24 tests) 18ms
 ✓ src/server/tenant-db.test.ts (18 tests) 412ms
 ✗ tests/authz-matrix.test.ts (110 tests | 1 failed)
   → AREA_MANAGER · commitment.update · sin ser responsable
     expected false, received true

 Test Files  1 failed | 6 passed (7)
      Tests  1 failed | 186 passed (187)
```

- **✓** pasó · **✗** falló.
- En un fallo, Vitest muestra el **nombre del test** (que describe la regla) y **qué esperaba vs. qué recibió**. Con eso ya sabes qué regla se rompió.
- Mira también el **total**: si un punto nuevo no sumó tests, algo falta.

## 3. Qué mirar al revisar (5 minutos por punto)

1. **Los nombres de los tests leen como reglas de negocio.** Abre el archivo `*.test.ts` y lee solo las líneas `it("…")`. Deberías reconocer los criterios de aceptación de la spec. Si un criterio no tiene test, pídelo.
2. **Hay casos negativos**, no solo el caso feliz: "otro cliente no puede", "sin permiso lanza error", "transición inválida se rechaza". En seguridad, los negativos son los importantes.
3. **Los tests usan la base de prueba** (`decide_test`), nunca tus datos de desarrollo.
4. **Nada está desactivado:** busca `it.skip`, `it.only`, `describe.skip` o `xit`. No deben quedar en el código.
5. **Prueba de sabotaje** (la más útil para aprender): rompe la regla a propósito y confirma que el test falla. Ejemplos:
   - En `src/server/authz/can.ts`, comenta el bloque "4. Segregación de funciones" → `npm run test` → debe fallar el test de segregación.
   - En `src/server/tenant-db.ts`, comenta la línea que añade `tenantId` al `where` → deben fallar los tests de aislamiento.
   - **Deshaz el cambio** (`git checkout -- <archivo>`) y vuelve a ejecutar: todo en verde.

   Si rompes una regla y ningún test falla, ese test no protege nada: tráelo al chat.

## 4. Tests manuales (en la app)

Los tests automáticos cubren las reglas del servidor. Siempre conviene además un recorrido rápido en `npm run dev`:
- ingresar con un usuario de prueba (doble factor), ver el inicio, salir;
- lo específico de cada punto que indique su paso.

## 5. Antes del commit

```bash
npm run lint && npm run typecheck && npm run test
```

Los tres en verde. Si uno falla, no se hace commit.
