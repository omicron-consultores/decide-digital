# 09 — Plan y calendario

> **Estado: en pausa** (2026-12-22). Sin noticias de la firma; las fechas de abajo no se actualizan hasta retomarlo.

## Supuestos

- **Dedicación:** media jornada o algo más (~20–25 h/semana), más 1–2 h algunos fines de semana.
- **Desarrollo asistido por IA:** Claude Code escribe la mayor parte del código; Kurt especifica, revisa y prueba.
- **Firma de ENDE Andina:** sin confirmar. Fecha de referencia: **26-nov-2026**. Si se mueve, el calendario técnico no cambia; cambian las fechas del TDR (día 45, día 90).
- **Navidad y Año Nuevo** reducen la capacidad de la segunda quincena de diciembre.

## Calendario

| Semana | Fechas | Puntos del índice | Avance al cierre |
|---|---|---|---|
| 0 | 13 – 15 nov | 0.1 plano · 0.2 entorno · 0.3 repositorio y esqueleto | 10% |
| 1 | 16 – 22 nov | 1.1 base de datos · 1.2 autenticación 2FA · 1.3 aislamiento | 26% |
| 2 | 23 – 29 nov | 1.4 permisos · 1.5 auditoría · 1.6 staging → **Hito A** | 35% |
| 3 | 30 nov – 6 dic | 2.1 temas · 2.2 respaldos | 47% |
| 4 | 7 – 13 dic | 2.3 reuniones · 2.4 decisiones y compromisos · 2.5 seguimiento y cierre → **Hito B** | 65% |
| 5 | 14 – 20 dic | 3.1 alertas · 3.2 resultados clave · 3.3 Directorio | 78% |
| 6 | 21 dic – 3 ene | 3.4 tablero · 3.5 reportes · 3.6 terminología → **Hito C** (capacidad reducida) | 90% |
| 7 | 4 – 10 ene | 4.1 datos demo · 4.2 seguridad + E2E · 4.3 Docker producción → **100%** | 100% |

## Relación con las fechas del TDR (si se firma el 26-nov)

| Hito del TDR | Fecha aprox. | Qué debe existir | Dónde estamos según este plan |
|---|---|---|---|
| Día 45: ciclo principal en uso | ~10 ene 2027 | F2 configurado con datos reales en la infraestructura aprobada | F2 terminado ~13 dic; hay 4 semanas para configurar e instalar |
| Día 90: producción | ~24 feb 2027 | Todo el alcance, capacitación, aceptación | F3 y F4 listos ~10 ene; queda IA, SSO, refuerzo de seguridad |

## Riesgos del plan

| Riesgo | Efecto | Mitigación |
|---|---|---|
| El levantamiento de ENDE Andina (reuniones, notas) consume horas de desarrollo | Retraso de 1–2 semanas | Sumar a una segunda persona desde diciembre (Gastón lo ofreció) |
| Herramientas nuevas para Kurt (Docker, Better Auth, Prisma 7, Playwright) | Curva de aprendizaje en semanas 0–2 | Pasos guiados (`pasos/`), una herramienta a la vez |
| El código generado por IA tiene fallos de seguridad sutiles | Fuga de datos entre clientes | Tests de aislamiento obligatorios (D-011) y revisión de seguridad en F4.2 |
| El TDR mantiene ASVS nivel 2, SSO y SLA exigentes | Más trabajo del que cabe en este plan | Este índice cubre la muestra; el alcance contratado tendrá su propio plan |
| Cambios de reglas tras el levantamiento | Retrabajo | Reglas variables en configuración desde el inicio (`07-variabilidad.md`) |

## Forma de trabajo por cada punto del índice

1. **Spec** (`docs/specs/NN-nombre.md`, plantilla en `specs/_plantilla.md`): la redacta Claude en el chat del proyecto; Kurt la revisa.
2. **Paso** (`docs/pasos/`): solo cuando hay herramientas nuevas que aprender.
3. **Implementación** con Claude Code, leyendo `CLAUDE.md` + la spec.
4. **Verificación**: tests y el criterio de hecho del índice.
5. **Revisión** de Kurt con apoyo del chat: qué hace el código y por qué.
6. **Commit** y actualización de `00-indice-avance.md`.
