# 02 — Glosario

Vocabulario común entre negocio y código. **Regla:** en el código se usa siempre el término en inglés de la columna "Código"; en la interfaz, el término en español (o el que configure cada cliente, ver `07-variabilidad.md`).

## Conceptos de negocio

| Término | Código | Definición |
|---|---|---|
| Cliente | `Tenant` | Entidad que usa la plataforma con datos aislados. Ej.: ENDE Andina S.A.M. |
| Unidad organizacional | `OrgUnit` | Parte de la estructura del cliente, en árbol. Ej.: Gerencia General → Gerencia Administrativa Financiera. |
| Instancia decisora | `DecisionBody` | Quien decide. Puede ser **unipersonal** (Gerencia General) o **colegiada** (Comité, Directorio). Puede no tener usuarios en el sistema (Directorio en ENDE Andina). |
| Tema / Expediente | `Topic` | Asunto que requiere decisión. Tiene código único (ej. `AND-2026-0001`) y concentra todo su historial. Es la entidad central. |
| Respaldo | `Document` (kind `SUPPORT`) | Documento que sustenta un tema: informe técnico, legal, financiero, de riesgos. |
| Tipo de respaldo | `DocumentType` | Catálogo configurable. Algunos pueden ser **mínimos obligatorios** para presentar un tema. |
| Excepción por urgencia | `Topic.urgencyException` | Presentar un tema sin los respaldos mínimos, con justificación obligatoria que queda auditada. |
| Reunión / Sesión | `Meeting` | Encuentro de una instancia colegiada en una fecha. Tiene agenda, participantes y acta. |
| Punto de agenda | `AgendaItem` | Un tema incluido en una reunión. |
| Acta | `Document` (kind `MINUTES`) | Documento que registra lo tratado en una reunión. |
| Decisión | `Decision` | Lo que una instancia resolvió sobre un tema: aprobar, rechazar, instruir, postergar o elevar. **No se edita**: si hay error, se anula y se registra otra. |
| Compromiso / Acuerdo | `Commitment` | Obligación derivada de una decisión: responsable, unidad, plazo, indicador o resultado esperado, evidencia esperada. |
| Seguimiento | `CommitmentUpdate` | Registro de avance, comentario, reprogramación o causa de incumplimiento de un compromiso. |
| Reprogramación | `CommitmentUpdate` (type `RESCHEDULE`) | Cambio de plazo **con justificación**. El plazo original se conserva. |
| Evidencia | `Document` (kind `EVIDENCE`) | Documento que demuestra el cumplimiento de un compromiso. |
| Validación de cierre | `Commitment.status = CLOSED` | Confirmación, por quien corresponde, de que la evidencia es suficiente. |
| Semáforo | (calculado) | Estado visual de un compromiso: en plazo, por vencer, vencido, cerrado. **No se guarda**: se calcula. |
| Alerta | `Notification` (type `ALERT_*`) | Aviso automático antes o después del vencimiento de un compromiso. |
| Resultado clave | `KeyResult` | Resultado prioritario de una gerencia en un ciclo, con indicador y meta. Máximo N por gerencia y ciclo (regla de 3 en ENDE). |
| Ciclo | `Cycle` | Periodo de gestión para los resultados clave (ej. semana, mes, trimestre; lo define el cliente). |
| Elevación | `Decision` (type `ELEVATE`) | Decisión de una instancia de llevar el tema a otra superior (ej. Gerencia General → Directorio). |
| Resolución del Directorio | `Decision` del `DecisionBody` Directorio | La registra Secretaría, porque el Directorio no usa el sistema. |
| Anulación | `cancelledAt` + `cancelReason` | Forma de "eliminar" un registro de negocio sin borrarlo. |
| Bitácora / Auditoría | `AuditEvent` | Registro inalterable de quién hizo qué, cuándo, y estado antes/después. |
| Terminología | `TenantSetting` (key `terminology.*`) | Nombres que el cliente prefiere ("Acuerdo" en vez de "Compromiso"). |

## Conceptos técnicos (para Kurt)

| Término | Qué es | Dónde aparece |
|---|---|---|
| Multi-tenant | Un mismo sistema sirve a varios clientes con datos separados | `tenantId` en las tablas; `06-arquitectura.md` |
| Autenticación | Comprobar **quién eres** | Better Auth |
| Autorización | Decidir **qué puedes hacer** | `src/server/authz` |
| 2FA / TOTP | Segundo factor: código de 6 dígitos de una app (Google Authenticator, Authy) | Better Auth, plugin `twoFactor` |
| SSO | Entrar con la cuenta corporativa del cliente | Posterior; protocolos OIDC o SAML |
| ORM | Librería que traduce entre objetos TypeScript y tablas SQL | Prisma |
| Migración | Script versionado que cambia la estructura de la base de datos | `prisma/migrations` |
| Seed | Script que carga datos iniciales o de prueba | `prisma/seed.ts` |
| Transacción | Varias escrituras que se guardan todas o ninguna | Registrar decisión |
| Server Action | Función de servidor de Next.js que se llama desde un formulario | `src/app/**/actions.ts` |
| Adaptador | Interfaz única con implementaciones intercambiables | Almacenamiento, correo, IA |
| Contenedor (Docker) | Paquete que corre igual en cualquier máquina | Desarrollo y producción |
| Staging | Ambiente de pruebas publicado, con datos ficticios | F1.6 |
| E2E | Prueba de punta a punta que usa la app como un usuario | Playwright |
