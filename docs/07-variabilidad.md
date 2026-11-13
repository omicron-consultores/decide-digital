# 07 — Variabilidad: núcleo vs. configuración

**Regla:** si un concepto es igual en todos los clientes → **núcleo** (código). Si varía con un patrón claro → **configuración** (datos). Si solo varía en un cliente → **no se generaliza todavía**; se resuelve con configuración simple o se espera al segundo caso.

## Matriz de variabilidad v0

Columnas: ENDE Andina (primer cliente, hipótesis), ENDE Matriz (documentado en el Reglamento y el Modelo de Dirección), y una entidad pública genérica (ministerio o empresa pública de otro sector, supuesto).

| Concepto | ENDE Andina | ENDE Matriz | Otra entidad pública | Resolución |
|---|---|---|---|---|
| Ciclo tema → decisión → compromiso → cierre | Sí | Sí | Sí | **Núcleo** |
| Expediente con código único | Sí | Sí (exigido por Reglamento) | Sí | **Núcleo**; prefijo configurable |
| Auditoría, no borrado | Sí | Sí | Sí (Contraloría) | **Núcleo** |
| Estructura organizacional | GG + 4 gerencias | Presidencia + gerencias corporativas + filiales | Despacho + direcciones | **Configuración** (árbol `OrgUnit`) |
| Instancias decisoras | GG (unipersonal), reunión gerencial, Directorio (sin usuarios) | Comité Corporativo, comités de filiales | Despacho, comités técnicos | **Configuración** (`DecisionBody`) |
| Elevación a instancia superior | GG → Directorio | Comité → Presidencia/Directorio | Dirección → Despacho | **Núcleo** (decisión `ELEVATE`) + configuración (`escalatesToId`) |
| Quién registra decisiones | Secretaría (hipótesis) | Secretaría técnica | Secretaría / asesor | **Configuración** (permiso por rol) |
| Quién valida el cierre | ¿Superior? ¿GG? | Comité / gerencia | Variable | **Configuración** (`commitments.closureValidator`) |
| Respaldos mínimos | Por definir | Técnico, legal, financiero, riesgos (Reglamento) | Variable | **Configuración** (`DocumentType.isMinimumRequired`) |
| Excepción por urgencia | Sí (TDR) | Sí | Probable | **Núcleo** (activable) |
| Regla de 3 resultados clave | Sí (TDR) | Sí (Modelo) | Quizás no | **Configuración** (`keyResults.enabled`, `maxPerUnitPerCycle`) |
| Duración del ciclo | ¿Semanal/mensual? | Semanal | Variable | **Configuración** (`Cycle`) |
| Alertas | 3 días, 1 día, mismo día, vencido | Similar | Variable | **Configuración** (`alerts.offsetsDays`) |
| Terminología ("Acuerdo", "Compromiso", "Resolución") | Por definir | "Acuerdo" | Variable | **Configuración** (`terminology.*`) |
| Temas reservados | Por definir | Probable | Probable | **Núcleo** (`confidentiality`) |
| Reporte para la entidad matriz | Sí (ENDE Corporación) | No aplica | Quizás (ministerio cabeza de sector) | **Núcleo** (reporte exportable) |
| Inicio de sesión | ¿Cuentas propias o SSO? | ¿SSO? | Variable | **Adaptador** (Better Auth: local o SSO) |
| Correo | ¿Institucional? | Institucional | Institucional | **Adaptador** |
| Alojamiento | ¿Su infraestructura o nube aprobada? | Su infraestructura | Su infraestructura | **Despliegue** (contenedores) |
| Proveedor de IA | Por aprobar | Por aprobar | Variable | **Adaptador** |
| Matriz de permisos por registro (ACL) | No | Quizás | Quizás | **No se generaliza todavía** |
| Motor de flujos con pasos personalizados | No | Quizás | Quizás | **No se construye** |

## Parámetros de configuración v0 (`TenantSetting`)

| Clave | Tipo | Valor ENDE Andina (hipótesis) |
|---|---|---|
| `topics.requireMinimumDocuments` | boolean | `true` |
| `topics.allowUrgencyException` | boolean | `true` |
| `alerts.offsetsDays` | number[] | `[3, 1, 0]` + alerta de vencido |
| `alerts.dueSoonThresholdDays` | number | `3` |
| `commitments.closureValidator` | `SUPERIOR_OF_RESPONSIBLE` \| `SECRETARIAT` \| `DECISION_BODY` | `SUPERIOR_OF_RESPONSIBLE` |
| `keyResults.enabled` | boolean | `true` |
| `keyResults.maxPerUnitPerCycle` | number | `3` |
| `terminology.topic.singular` / `.plural` | string | "Tema" / "Temas" |
| `terminology.commitment.singular` / `.plural` | string | "Compromiso" / "Compromisos" |
| `terminology.decision.singular` / `.plural` | string | "Decisión" / "Decisiones" |
| `branding.displayName` | string | "ENDE Decide Digital" |

## Paquete de cliente (tenant pack)

Cada implementación tiene un script versionado en `tenants/<slug>/tenant.ts` que crea su estructura, instancias, roles, catálogos y parámetros. Permite recrear la configuración de un cliente en cualquier ambiente y documenta qué se personalizó. El primero es `tenants/ende-andina/tenant.ts` (hipótesis hasta el levantamiento).
