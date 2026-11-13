# Implementación ENDE Andina S.A.M.

> Estado: **hipótesis**. Todo lo marcado [H] se confirma o corrige en el levantamiento. Lo marcado [TDR] proviene del borrador de TDR de licencia (nov-2026).

## Datos del cliente

| Campo | Valor |
|---|---|
| `slug` | `ende-andina` |
| Nombre | ENDE ANDINA S.A.M. |
| Tipo | Sociedad Anónima Mixta, filial del grupo ENDE |
| Zona horaria | `America/La_Paz` |
| Prefijo de códigos | `AND` [H] → temas `AND-2026-0001` |
| Nombre visible | ENDE Decide Digital |
| Gerente General a.i. | Ing. César Alejandro Maldonado Salazar |

## Estructura organizacional [H]

```
Gerencia General (GG)
├── Gerencia Administrativa Financiera (GAF)
├── Gerencia de Operación y Mantenimiento (GOM)
├── Gerencia de Planificación y Proyectos (GPP)
├── Gerencia Comercial (GCO)
└── Asesoría Legal (AL) — unidad de apoyo
```

> Fuentes discrepan: la web publicada muestra "Gerencia Comercial y de Proyectos" (3 gerencias); el trabajo del TDR consideró 4 gerencias. **Confirmar organigrama vigente.**

## Instancias decisoras [H]

| Instancia | Tipo | Usuarios en sistema | Eleva a |
|---|---|---|---|
| Gerencia General | Unipersonal | Sí | Directorio |
| Reunión Gerencial | Colegiada (preside GG) | Sí | Gerencia General |
| Directorio | Colegiada | **No** [TDR]; registra Secretaría | Junta de Accionistas (fuera del piloto) |

## Roles y usuarios [H]

Mínimo de **20 usuarios nominados** [TDR]. Roles plantilla: ver `05-roles-y-permisos.md`. Rol de Secretaría **obligatorio** [TDR].

## Parámetros [H]

Ver tabla en `07-variabilidad.md`. Alertas 3 días, 1 día, mismo día [TDR]; regla de 3 resultados clave configurable [TDR].

## Reporte para ENDE Corporación [TDR]

Reporte ejecutivo exportable con un clic (PDF y hoja de cálculo). ENDE Corporación no es usuario del sistema.

## Preguntas para el levantamiento (alimentan la nota de requerimiento)

1. Organigrama vigente y nombres exactos de unidades.
2. Reuniones gerenciales: frecuencia, participantes, quién convoca, quién redacta el acta.
3. Atribuciones de la Gerencia General frente al Directorio: qué temas se elevan.
4. Persona que ejercerá la Secretaría en la plataforma.
5. Respaldos mínimos exigidos para tratar un tema; casos de urgencia.
6. Duración del ciclo de resultados clave.
7. Quién valida el cierre de un compromiso; quién registra decisiones.
8. Temas reservados: existencia y quién los ve.
9. Lista de usuarios: nombre, cargo, unidad, correo institucional.
10. Infraestructura: alojamiento, correo institucional, directorio corporativo (SSO), políticas de respaldo.
11. Proveedor de IA autorizado.
12. Contenido del reporte ejecutivo para Directorio y ENDE Corporación.
