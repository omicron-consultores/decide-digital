# 03 — Ciclo de estados

Los estados se implementan como **máquinas de estados en código** (`src/server/modules/*/state.ts`): una lista explícita de estados y de transiciones permitidas, cada una con su permiso requerido. El servidor rechaza cualquier transición que no esté en la lista.

Algunas variantes se activan por configuración del cliente (marcadas con ⚙︎, ver `07-variabilidad.md`).

---

## 1. Tema / Expediente (`Topic.status`)

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> SUBMITTED: presentar\n(respaldos mínimos ⚙︎ o excepción por urgencia)
    SUBMITTED --> RETURNED: observar / devolver\n(con motivo)
    RETURNED --> SUBMITTED: presentar de nuevo
    SUBMITTED --> SCHEDULED: incluir en agenda de reunión
    SUBMITTED --> DECIDED: decisión sin reunión\n(instancia unipersonal)
    SCHEDULED --> SUBMITTED: retirar de agenda
    SCHEDULED --> DECIDED: decisión en reunión
    DECIDED --> ELEVATED: decisión de tipo ELEVATE
    ELEVATED --> DECIDED: resolución de la instancia superior
    DECIDED --> IN_FOLLOW_UP: tiene compromisos abiertos
    DECIDED --> CLOSED: decisión sin compromisos
    IN_FOLLOW_UP --> CLOSED: todos los compromisos cerrados o anulados
    DRAFT --> WITHDRAWN: retirar (con motivo)
    RETURNED --> WITHDRAWN: retirar (con motivo)
    CLOSED --> [*]
    WITHDRAWN --> [*]
```

| Estado | Significado | Quién lo produce (v0) |
|---|---|---|
| `DRAFT` | En preparación por la gerencia proponente | Gerente de área / apoyo |
| `SUBMITTED` | Presentado, listo para tratarse | Gerente de área |
| `RETURNED` | Devuelto con observaciones | Secretaría / Gerencia General |
| `SCHEDULED` | Incluido en la agenda de una reunión | Secretaría |
| `DECIDED` | Tiene una decisión vigente | Quien registra la decisión (Secretaría / Gerencia General) |
| `ELEVATED` | Elevado a una instancia superior, esperando su resolución | Automático al registrar decisión `ELEVATE` |
| `IN_FOLLOW_UP` | Decisión tomada, con compromisos abiertos | Automático |
| `CLOSED` | Ciclo concluido | Automático |
| `WITHDRAWN` | Retirado antes de decidirse | Proponente (con motivo) |

**Reglas:**
- `DECIDED`, `ELEVATED`, `IN_FOLLOW_UP` y `CLOSED` **no se asignan a mano**: los deriva el servicio al registrar decisiones o cerrar compromisos.
- Una decisión anulada devuelve el tema al estado previo a esa decisión (queda en la auditoría).
- Toda transición genera un `AuditEvent` con estado anterior y nuevo.

---

## 2. Reunión (`Meeting.status`)

```mermaid
stateDiagram-v2
    [*] --> PLANNED
    PLANNED --> CONVENED: convocar\n(agenda cerrada, notifica participantes)
    CONVENED --> HELD: registrar realización
    HELD --> MINUTES_APPROVED: acta adjunta y aprobada
    PLANNED --> CANCELLED: cancelar (con motivo)
    CONVENED --> CANCELLED: cancelar (con motivo)
    MINUTES_APPROVED --> [*]
    CANCELLED --> [*]
```

- La agenda se puede modificar en `PLANNED`. En `CONVENED` la agenda queda **cerrada** (requisito del TDR); un cambio exige motivo y queda auditado.
- Las decisiones se registran con la reunión en `HELD` o `MINUTES_APPROVED`.

---

## 3. Compromiso (`Commitment.status`)

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> IN_REVIEW: responsable envía evidencia
    IN_REVIEW --> OPEN: validador observa\n(con motivo)
    IN_REVIEW --> CLOSED: validador acepta ⚙︎
    OPEN --> CANCELLED: anular (con motivo,\nsolo instancia decisora o Secretaría)
    IN_REVIEW --> CANCELLED: anular (con motivo)
    CLOSED --> [*]
    CANCELLED --> [*]
```

| Estado | Significado |
|---|---|
| `OPEN` | En ejecución. Admite avances, comentarios y reprogramaciones. |
| `IN_REVIEW` | El responsable dice que cumplió y adjuntó evidencia. |
| `CLOSED` | Cumplimiento validado. |
| `CANCELLED` | Anulado con motivo (por ejemplo, una decisión posterior lo dejó sin efecto). |

**Quién valida el cierre** ⚙︎ (configurable por cliente):
- `SUPERIOR_OF_RESPONSIBLE`: el jefe de la unidad responsable (por defecto);
- `SECRETARIAT`: la Secretaría;
- `DECISION_BODY`: quien tomó la decisión (ej. Gerencia General).

**Reprogramar no es un estado**: es un `CommitmentUpdate` de tipo `RESCHEDULE` con nuevo plazo y justificación obligatoria. El plazo original se conserva en el compromiso (`originalDueDate`).

**"Vencido" no es un estado**: es un cálculo (ver semáforo).

---

## 4. Semáforo (calculado, nunca guardado)

| Color | Condición |
|---|---|
| 🟢 En plazo | `OPEN` y faltan más de N días ⚙︎ (por defecto 3) |
| 🟡 Por vencer | `OPEN` o `IN_REVIEW` y faltan N días o menos |
| 🔴 Vencido | `OPEN` o `IN_REVIEW` y la fecha límite ya pasó |
| ⚪ Cerrado | `CLOSED` |

Se calcula con la fecha en la zona horaria del cliente (`America/La_Paz` para ENDE Andina).

## 5. Alertas

Un job diario revisa compromisos `OPEN` / `IN_REVIEW` y crea notificaciones según los desfases configurados ⚙︎ (ENDE Andina: 3 días antes, 1 día antes, el mismo día, y vencido). Cada alerta se envía **una sola vez** por compromiso y desfase (clave única), aunque el job se ejecute dos veces.

## 6. Resultado clave (`KeyResult.status`)

`ACTIVE → ACHIEVED | NOT_ACHIEVED | CANCELLED` al cierre del ciclo. Límite de resultados activos por unidad y ciclo ⚙︎ (ENDE: 3).
