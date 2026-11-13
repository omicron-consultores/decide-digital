# 01 — Producto: Decide Digital

## Qué es

**Decide Digital** es una plataforma web que gestiona de forma trazable el **ciclo completo de una decisión institucional**:

```
tema → respaldos → revisión → reunión/agenda → decisión → compromiso (responsable + plazo + indicador)
     → seguimiento → alertas → evidencia → validación → cierre → reportes/tablero
```

Su valor central: en cualquier momento se puede **reconstruir** quién planteó un asunto, qué información lo respaldaba, qué instancia decidió, qué se decidió, quién quedó responsable, con qué plazo, qué pasó durante el seguimiento y con qué evidencia se cerró.

## Producto base vs. implementación

| Término | Significado |
|---|---|
| **Decide Digital** | El software base. Propiedad de Omicrón. Un solo código para todos los clientes. |
| **Implementación ENDE Andina** | La configuración de Decide Digital para ENDE Andina S.A.M.: su estructura, usuarios, roles, órganos decisores, catálogos y terminología. Dentro del grupo ENDE la solución se presenta como "ENDE Decide Digital". |
| **Cliente (tenant)** | Cada entidad que usa la plataforma con sus datos aislados. ENDE Andina es el primero. |

> El nombre "Decide Digital" es provisional hasta que Gastón lo confirme (ver `08-decisiones.md`, D-001). En el código se usa `decide` como prefijo neutro, así un cambio de nombre no obliga a refactorizar.

## Para quién

Entidades **públicas y semipúblicas** bolivianas: empresas del grupo ENDE, otras empresas públicas, ministerios, gobernaciones y entidades descentralizadas. No está pensado para empresas privadas.

Esto permite asumir en el núcleo exigencias propias del sector público (Ley 1178 SAFCO, control posterior de la Contraloría):

- auditoría estricta de toda acción;
- **ningún registro de negocio se borra**: se anula con motivo;
- el expediente debe poder reconstruirse ante un control posterior;
- la responsabilidad queda en quien recomienda o ejecuta, no solo en quien aprueba.

## Principios de producto

1. **El centro es el tema/expediente, no la reunión.** Hay decisiones sin reunión (por ejemplo, de la Gerencia General). La reunión es un lugar donde se decide, no el objeto principal.
2. **Visibilidad ≠ autoridad.** Ver un tema no da derecho a decidir ni a cerrar compromisos.
3. **Primero ENDE Andina, genérico solo donde es barato hoy y caro mañana.** Tablas con `tenantId`, permisos en servidor, auditoría y terminología en base de datos son genéricos desde el día uno. Todo lo demás se generaliza cuando un segundo cliente lo pida.
4. **Configuración sí, personalización no.** Lo que cambia entre clientes se expresa como datos (catálogos, parámetros, roles), nunca como copias del código.
5. **Sencillo para usuarios no técnicos.** Gerentes y secretarías: pocas pantallas, acciones claras, uso cómodo en celular.
6. **Los datos son del cliente.** Exportación completa en formatos abiertos siempre disponible.

## Qué NO es (por ahora)

- Un motor de flujos genérico tipo BPMN.
- Un gestor documental completo (se guardan respaldos y evidencias, no se gestiona todo el archivo institucional).
- Un sistema de firma digital.
- Una herramienta de gestión de proyectos o de tareas personales.
- Una app móvil nativa (es web adaptable a celular).

## Funcionalidades mínimas (referencia: TDR ENDE Andina)

| Etapa | Funcionalidad |
|---|---|
| Convocar | Reuniones con fecha, modalidad, participantes, agenda cerrada y documentación previa |
| Priorizar | Hasta N resultados clave por gerencia y ciclo (regla de 3, configurable). Expediente con código único |
| Decidir | Decisión estructurada con respaldos; respaldos mínimos con excepción justificada por urgencia; elevación al Directorio y registro de su resolución |
| Notificar | Notificación a responsables en plataforma y por correo |
| Seguir | Avance, comentarios, reprogramación justificada, causas de incumplimiento, evidencias, validación, cierre; semáforo; alertas 3 días / 1 día / mismo día / vencido |
| Informar | Actas, tablero ejecutivo, vista por gerencia, reportes exportables a PDF y hoja de cálculo |
| IA asistiva | Resumen de actas, borrador de reporte ejecutivo, patrones de incumplimiento (posterior, con validación humana) |
| Administración | Usuarios, roles, unidades, tipos de respaldo, plazos de alerta; bitácora completa |
