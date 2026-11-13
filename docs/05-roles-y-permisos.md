# 05 — Roles y permisos v0

> Estado: **hipótesis de trabajo** para ENDE Andina. La matriz real se valida en el levantamiento. **No** se reutiliza la matriz hipotética anterior de ENDE Matriz.

## Cómo funciona la autorización

Toda acción pasa por una sola función en el servidor:

```ts
can(ctx, permission, resource?) // → true | false
assertCan(ctx, permission, resource?) // lanza error 403 si no
```

La respuesta combina cinco cosas:

1. **Usuario** autenticado (sesión de Better Auth, con 2FA completado).
2. **Cliente** activo (`ctx.tenantId`); el recurso debe pertenecer a ese cliente.
3. **Rol** del usuario en ese cliente, con su lista de permisos.
4. **Alcance del rol**: `OWN_UNIT` (solo su unidad y las dependientes) o `ALL_UNITS`.
5. **Reglas del recurso**: confidencialidad, si es el responsable, si es el validador designado, etc.

> **Ocultar un botón en React no es seguridad.** La interfaz puede ocultar acciones para comodidad, pero el servidor siempre vuelve a comprobar.

## Catálogo de permisos (definido en código)

| Permiso | Acción |
|---|---|
| `topic.read` | Ver temas y expedientes (según alcance) |
| `topic.create` | Crear un tema en borrador |
| `topic.submit` | Presentar un tema (o volver a presentarlo) |
| `topic.return` | Observar / devolver un tema |
| `topic.withdraw` | Retirar un tema propio |
| `topic.urgency_exception` | Presentar sin respaldos mínimos, con justificación |
| `document.upload` | Subir respaldos o evidencias |
| `document.read` | Descargar documentos (según alcance y confidencialidad) |
| `meeting.manage` | Crear, convocar, cancelar reuniones; gestionar agenda y acta |
| `decision.record` | Registrar decisiones (y resoluciones del Directorio) |
| `decision.cancel` | Anular una decisión con motivo |
| `commitment.update` | Registrar avance, comentario, causa de incumplimiento (si es responsable) |
| `commitment.reschedule` | Reprogramar con justificación |
| `commitment.submit_review` | Enviar evidencia para cierre (si es responsable) |
| `commitment.validate` | Aceptar u observar el cierre (si es el validador designado) |
| `commitment.cancel` | Anular un compromiso |
| `keyresult.manage` | Gestionar resultados clave de su unidad |
| `dashboard.view` | Ver el tablero (según alcance) |
| `report.export` | Exportar reportes |
| `admin.users` | Gestionar usuarios y membresías |
| `admin.config` | Gestionar unidades, instancias, catálogos, parámetros y terminología |
| `audit.read` | Consultar la bitácora |

## Roles plantilla para ENDE Andina (hipótesis)

| Rol (`key`) | Nombre | Alcance | Quién |
|---|---|---|---|
| `GENERAL_MANAGER` | Gerencia General | Todas las unidades | Gerente General |
| `SECRETARIAT` | Secretaría de Gerencia General | Todas las unidades | Secretaria / asistente de GG (rol **obligatorio**) |
| `AREA_MANAGER` | Gerente de área | Su unidad | Gerentes de las gerencias de área |
| `SUPPORT_USER` | Usuario de apoyo | Su unidad | Profesionales que preparan respaldos (ej. Asesoría Legal) |
| `FUNCTIONAL_ADMIN` | Administrador funcional | Todas las unidades | Persona de ENDE Andina que administra usuarios y catálogos |

El Directorio y ENDE Corporación **no son usuarios** del sistema en el piloto.

## Matriz v0

✔ = permitido · ◐ = permitido con condición · — = no permitido

| Permiso | GG | Secretaría | Gerente área | Apoyo | Admin funcional |
|---|---|---|---|---|---|
| `topic.read` | ✔ | ✔ | ◐ su unidad + temas en agenda donde participa | ◐ su unidad | — |
| `topic.create` | ✔ | ✔ | ✔ | ✔ | — |
| `topic.submit` | ✔ | ✔ | ✔ | — | — |
| `topic.return` | ✔ | ✔ | — | — | — |
| `topic.withdraw` | ✔ | — | ◐ si es proponente | — | — |
| `topic.urgency_exception` | ✔ | — | ◐ con justificación | — | — |
| `document.upload` | ✔ | ✔ | ✔ | ✔ | — |
| `document.read` | ✔ | ✔ | ◐ alcance | ◐ alcance | — |
| `meeting.manage` | ✔ | ✔ | — | — | — |
| `decision.record` | ✔ | ✔ | — | — | — |
| `decision.cancel` | ✔ | — | — | — | — |
| `commitment.update` | ◐ si es responsable | ✔ | ◐ si es responsable | — | — |
| `commitment.reschedule` | ✔ | ✔ | ◐ si es responsable | — | — |
| `commitment.submit_review` | ◐ si es responsable | — | ◐ si es responsable | — | — |
| `commitment.validate` | ◐ si es validador | ◐ si es validador | ◐ si es validador | — | — |
| `commitment.cancel` | ✔ | ✔ | — | — | — |
| `keyresult.manage` | ✔ | ✔ | ◐ su unidad | — | — |
| `dashboard.view` | ✔ todo | ✔ todo | ◐ su unidad | — | — |
| `report.export` | ✔ | ✔ | ◐ su unidad | — | — |
| `admin.users` | — | — | — | — | ✔ |
| `admin.config` | — | — | — | — | ✔ |
| `audit.read` | ✔ | ✔ | — | — | ✔ |

**Confidencialidad:** un tema `RESTRICTED` solo lo ven la Gerencia General, la Secretaría, la unidad proponente y los participantes de la reunión donde se trata.

**Segregación de funciones:** quien envía un compromiso a cierre no puede validarlo él mismo, aunque tenga el rol.

## Preguntas para el levantamiento

- ¿Quién registra formalmente las decisiones: la Secretaría, la Gerencia General o ambas?
- ¿Quién valida el cierre de un compromiso?
- ¿Las gerencias de área ven los temas de otras gerencias?
- ¿Existen temas reservados? ¿Quién los ve?
- ¿Quién será el administrador funcional en ENDE Andina?
