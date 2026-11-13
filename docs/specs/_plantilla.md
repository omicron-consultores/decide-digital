# Spec NN — [Nombre de la funcionalidad]

| Campo | Valor |
|---|---|
| Punto del índice | X.Y (Z%) |
| Estado | Borrador / Revisada / Implementada |
| Depende de | Specs o puntos previos |

## 1. Objetivo
Una o dos frases: qué problema resuelve para el usuario.

## 2. Historias de usuario
- Como **[rol]**, quiero **[acción]** para **[beneficio]**.

## 3. Reglas de negocio
1. Regla verificable (ej. "Un tema solo se presenta si tiene todos los respaldos mínimos, salvo excepción por urgencia con justificación de al menos 20 caracteres").

## 4. Datos
Entidades y campos que se crean o usan (referencia a `04-modelo-de-datos.md`). Cambios al esquema, si los hay.

## 5. Estados y transiciones
Referencia a `03-ciclo-de-estados.md` y transiciones que cubre esta spec.

## 6. Permisos
| Acción | Permiso | Condición adicional |
|---|---|---|

## 7. Pantallas y acciones
- Pantalla: qué muestra, qué acciones ofrece.
- Server Actions: nombre, entrada (esquema Zod), salida, errores.

## 8. Auditoría y notificaciones
Qué `AuditEvent` y qué `Notification` se generan.

## 9. Criterios de aceptación (tests)
- [ ] Caso feliz: ...
- [ ] Aislamiento: un usuario de otro cliente no puede ...
- [ ] Permisos: un [rol] no puede ...
- [ ] Transición inválida: ...

## 10. Fuera de alcance
Lo que esta spec deliberadamente no cubre.

## 11. Preguntas abiertas
`TODO(levantamiento)` y dudas para Kurt.
