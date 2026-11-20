# Paso 06 — Autorización: permisos, alcance y condiciones

**Punto del índice:** 1.4 (5%) · **Tiempo estimado:** 2–3 h · **Rama:** `feat/1-4-autorizacion` · **Spec:** `docs/specs/1-4-autorizacion.md`

## Qué vas a aprender

### RBAC con atributos
- **RBAC** (*Role-Based Access Control*): los permisos se asignan a **roles**, y los usuarios tienen roles. Es lo que ya teníamos.
- Pero RBAC solo no alcanza: "un gerente puede registrar avance **de sus** compromisos" depende de un **atributo** del recurso (quién es el responsable). Combinar rol + atributos se suele llamar **ABAC** (*Attribute-Based*).
- Nuestra solución es un punto medio sencillo: **permiso + alcance + condición**, y las condiciones son un catálogo cerrado (4 valores) que cada cliente asigna por configuración. Potente sin ser un motor de reglas.

### Negar por defecto
Si falta información para decidir, la respuesta es **no**. Es un principio básico de seguridad: un error del programador debe producir un "acceso denegado" visible, nunca un acceso indebido silencioso.

### Segregación de funciones
Una misma persona no debe **hacer y aprobar** la misma cosa. Es un control interno clásico (lo pide la normativa de control gubernamental): quien dice "cumplí" no puede ser quien valida que cumplió.

### Tests "puros" y tests de tabla
`can()` es una función pura: recibe datos y devuelve verdadero o falso, sin base de datos. Sus tests son instantáneos. El test de matriz recorre una **tabla** (rol × permiso × situación → resultado esperado): si mañana alguien cambia un permiso por error, el test señala exactamente qué celda cambió.

---

## 1. Preparación

```bash
git checkout main && git pull
git checkout -b feat/1-4-autorizacion
docker compose up -d
```

> En tu carpeta hay un cambio sin commitear en `docs/00-indice-avance.md` (marqué el 1.3 como hecho, 26%) y dos archivos nuevos (`docs/specs/1-4-autorizacion.md` y este paso). Se van con el commit del 1.4.

## 2. Prompt para Claude Code (sesión nueva)

```
Lee CLAUDE.md y docs/specs/1-4-autorizacion.md completa. Tarea: implementar el punto 1.4 según esa spec.

Restricciones:
- Cambio de esquema: solo el enum PermissionCondition y la columna RolePermission.condition (por defecto NONE). Migración "permission_conditions". Recuerda que en Prisma 7 hay que ejecutar prisma generate después de migrar.
- Las condiciones de cada rol van en los paquetes de tenants/ (ende-andina y demo) según la tabla de la sección 5 de la spec. El código de src/ no puede mencionar roles concretos (nada de "SECRETARIAT" ni "AREA_MANAGER" en src/server/authz): las reglas dependen solo de permiso, alcance y condición.
- can() debe ser una función pura (sin base de datos). Niega por defecto si falta un dato.
- El test de matriz va en tests/authz-matrix.test.ts y su tabla esperada se escribe a partir de docs/05-roles-y-permisos.md (no a partir del paquete), para que detecte diferencias entre la documentación y la configuración.
- Sin dependencias nuevas.

Antes de tocar archivos, muéstrame el plan y espera mi aprobación. Al terminar: lint, typecheck y test en verde; muéstrame la salida de npm run test; `npm run db:reset` lo ejecuto yo. Luego marca el 1.4 como Hecho en docs/00-indice-avance.md (avance 31%), haz commit (incluye los cambios de docs/ que ya estaban), push y dame el enlace del PR.
```

## 3. Qué revisar
- [ ] `src/server/authz/` no contiene nombres de roles: solo permisos, alcance y condiciones.
- [ ] Un permiso con condición y un recurso sin el dato → `false`.
- [ ] La tabla del test de matriz se parece a la matriz de `05` (ábrelas lado a lado).
- [ ] `tenants/ende-andina/tenant.ts`: las celdas ◐ ahora son objetos con `condition`.
- [ ] La migración solo agrega el enum y la columna (ábrela).

## 4. Verificación
```bash
npm run db:reset
npm run test
npm run dev   # el ingreso y el inicio siguen funcionando
```

## ✅ Criterio de hecho (1.4)
Tests de permisos y matriz en verde, PR fusionado. **1.4 → avance 31%.** Siguiente: 1.5 (auditoría) y 1.6 (staging en Netlify) → **Hito A (35%)**.
