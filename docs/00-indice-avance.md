# Decide Digital — Índice de avance

> **Regla de uso:** cada mensaje de trabajo empieza con
> `Avance: X% → Y%`. **100%** = muestra online de Decide
> Digital funcionando con el caso de la implementación ENDE
> Andina (datos de demostración). Un punto suma su
> porcentaje **solo cuando cumple su criterio de hecho**
> (normalmente un test o una verificación concreta). No hay
> porcentajes parciales.

**Avance actual: 35%** (F0 completa: 0.1, 0.2 y 0.3; F1 completa: 1.1 a 1.6 → **Hito A**)

Última actualización: 2026-12-22

---

## F0 — Preparación · 10%

| #   | Punto                                                                             | %   | Criterio de hecho                                                                                                                       | Estado    |
| --- | --------------------------------------------------------------------------------- | --- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 0.1 | Plano del dominio y documentación base (`docs/`)                                  | 4   | Documentos revisados por Kurt, con sus correcciones                                                                                     | Entregado |
| 0.2 | Entorno de desarrollo: Node, Docker, Git, Claude Code                             | 3   | `node -v`, `docker compose version`, `claude --version` responden (ver `pasos/paso-01-entorno.md`)                                      | Hecho     |
| 0.3 | Repositorio `decide-digital`, esqueleto Next.js, `CLAUDE.md` y `docs/` en el repo | 3   | `npm run dev` abre la app; `docker compose up` levanta Postgres, SeaweedFS y Mailpit; primer commit en `main` (ver `pasos/paso-02-...`) | Hecho     |

## F1 — Cimientos · 25%

| #   | Punto                                                                                     | %   | Criterio de hecho                                                                                      | Estado    |
| --- | ----------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------ | --------- |
| 1.1 | Base de datos: Prisma, esquema núcleo, migración y seed (clientes "Demo" y "ENDE Andina") | 5   | `npx prisma migrate dev` sin errores; seed crea 2 clientes con sus unidades                            | Hecho     |
| 1.2 | Autenticación con Better Auth + doble factor                                              | 6   | Un usuario de prueba entra con contraseña + código TOTP; sin 2FA no accede                             | Hecho     |
| 1.3 | Contexto de cliente y aislamiento de datos                                                | 5   | **Test automático**: un usuario del cliente A no lee ni modifica datos del cliente B, ni cambiando IDs | Hecho     |
| 1.4 | Autorización: catálogo de permisos y roles por cliente                                    | 5   | Tests: cada rol puede/no puede las acciones de la matriz v0 (`05-roles-y-permisos.md`)                 | Hecho     |
| 1.5 | Auditoría de solo inserción                                                               | 2   | Toda escritura de negocio genera un `AuditEvent`; test lo verifica                                     | Hecho     |
| 1.6 | Staging online temprano (despliegue a pedido)                                             | 2   | CI en cada push; publicación en staging con un clic o con etiqueta de versión                          | Hecho     |

**Hito A** (≈ 35%): aislamiento entre clientes y permisos
demostrados con tests.

## F2 — Ciclo principal de la decisión · 30%

> Esto es lo que el TDR exige **en uso el día 45** desde la
> firma.

| #   | Punto                                                                                    | %   | Criterio de hecho                                                                                | Estado    |
| --- | ---------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------ | --------- |
| 2.1 | Temas / expedientes: código único, ciclo de estados                                      | 6   | Crear, presentar, observar y devolver un tema; transiciones inválidas rechazadas por el servidor | Pendiente |
| 2.2 | Respaldos documentales: almacenamiento, tipos, respaldos mínimos, excepción por urgencia | 6   | Subir y descargar con permiso; sin respaldos mínimos no se presenta salvo excepción justificada  | Pendiente |
| 2.3 | Reuniones: convocatoria, agenda, participantes, acta                                     | 5   | Reunión con agenda de temas presentados; acta adjunta                                            | Pendiente |
| 2.4 | Decisiones y compromisos (en una sola transacción)                                       | 7   | Registrar decisión crea compromisos + actualiza tema + audita; si algo falla, no se guarda nada  | Pendiente |
| 2.5 | Seguimiento, evidencia, validación y cierre                                              | 6   | Avance, reprogramación justificada, evidencia, validación por quien corresponde, cierre          | Pendiente |

**Hito B** (≈ 65%): desde un expediente se reconstruye quién
propuso, con qué respaldo, quién decidió, quién responde y
con qué evidencia se cerró.

## F3 — Funcionalidades completas del TDR · 25%

| #   | Punto                                                                               | %   | Criterio de hecho                                                                        | Estado    |
| --- | ----------------------------------------------------------------------------------- | --- | ---------------------------------------------------------------------------------------- | --------- |
| 3.1 | Alertas (3 días, 1 día, mismo día, vencido) y notificaciones en plataforma + correo | 6   | Job diario genera alertas correctas en un escenario de prueba; correo visible en Mailpit | Pendiente |
| 3.2 | Resultados clave por gerencia y ciclo (regla de 3, configurable)                    | 4   | No se puede registrar un 4.º resultado si el límite es 3; vinculación con compromisos    | Pendiente |
| 3.3 | Elevación al Directorio y registro de su resolución                                 | 3   | Tema elevado → resolución registrada por Secretaría → estado correcto                    | Pendiente |
| 3.4 | Tablero ejecutivo (Gerencia General) y vista por gerencia, con semáforo             | 6   | Cifras del tablero coinciden con los datos; acceso al expediente desde cada indicador    | Pendiente |
| 3.5 | Reportes y exportación PDF / hoja de cálculo; exportación completa de datos         | 4   | Reporte ejecutivo descargable; exportación CSV/JSON de todos los datos del cliente       | Pendiente |
| 3.6 | Terminología y parámetros por cliente desde la base de datos                        | 2   | Cambiar "Acuerdo" por "Compromiso" en configuración cambia la interfaz sin tocar código  | Pendiente |

**Hito C** (≈ 90%): todas las funcionalidades mínimas del
TDR (menos IA y SSO) operativas en staging.

## F4 — Muestra online · 10%

| #   | Punto                                                                        | %   | Criterio de hecho                                                                       | Estado    |
| --- | ---------------------------------------------------------------------------- | --- | --------------------------------------------------------------------------------------- | --------- |
| 4.1 | Datos de demostración de ENDE Andina y guion de la demo                      | 3   | Guion de 10 minutos recorre el ciclo completo sin errores                               | Pendiente |
| 4.2 | Revisión de seguridad básica + pruebas E2E del recorrido principal           | 4   | Checklist de seguridad v0 cumplido; Playwright pasa el recorrido completo               | Pendiente |
| 4.3 | Imagen Docker de producción probada (portabilidad a infraestructura de ENDE) | 3   | La app completa corre con `docker compose -f compose.prod.yml up` en una máquina limpia | Pendiente |

**100%: muestra online.**

---

## Fuera de este índice (después de la firma / levantamiento)

Capa de IA asistiva · SSO (OIDC/SAML) si ENDE Andina lo
exige · matriz de permisos real · instalación en la
infraestructura aprobada · refuerzo de seguridad hacia OWASP
ASVS nivel 2 · API documentada con OpenAPI · capacitación.
Tendrán su propio índice cuando se conozca el alcance
contratado.

## Mapa de documentos

| Archivo                            | Para qué sirve                                                        |
| ---------------------------------- | --------------------------------------------------------------------- |
| `01-producto.md`                   | Qué es Decide Digital, qué no es, principios                          |
| `02-glosario.md`                   | El vocabulario común (negocio ↔ código)                               |
| `03-ciclo-de-estados.md`           | Estados y transiciones de temas, reuniones y compromisos              |
| `04-modelo-de-datos.md`            | Entidades, campos y relaciones v0                                     |
| `05-roles-y-permisos.md`           | Catálogo de acciones, roles y matriz v0                               |
| `06-arquitectura.md`               | Stack, capas, carpetas, patrones obligatorios                         |
| `07-variabilidad.md`               | Qué es núcleo y qué es configuración por cliente                      |
| `08-decisiones.md`                 | Registro de decisiones (ADR) y pendientes                             |
| `09-plan-y-calendario.md`          | Calendario por semanas y riesgos                                      |
| `../tenants/ende-andina/README.md` | Implementación ENDE Andina: hipótesis y pendientes del primer cliente |
| `pasos/`                           | Tutoriales paso a paso para ejecutar cada punto                       |
| `specs/`                           | Especificaciones de cada funcionalidad antes de programarla           |
