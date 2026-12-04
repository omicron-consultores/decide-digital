# Verificaciones manuales pendientes

Lista de comprobaciones manuales que quedaron sin hacer. Se revisa al inicio de cada sesión de trabajo y se marca al completarlas. Si alguna falla, se reabre el punto correspondiente.

| # | Punto | Verificación | Cómo | Hecho |
|---|---|---|---|---|
| 1 | 1.2 | Salir y volver a entrar sin recargar: el botón dice "Ingresar" y funciona | `npm run dev` → ingresar → Salir → ingresar de nuevo | [x] 2026-11-24 |
| 2 | 1.2 | Tras salir, el botón "Atrás" del navegador no muestra el inicio | Salir → botón Atrás | [x] 2026-11-24 |
| 3 | 1.4 | Prueba de sabotaje de segregación de funciones | Comentar el bloque "4. Segregación de funciones" en `src/server/authz/can.ts` → `npm run test` debe fallar → `git checkout -- src/server/authz/can.ts` | [ ] |
| 4 | 1.5 | Reinicio y tests | `npm run db:reset` y `npm run test` en verde | [ ] |
| 5 | 1.5 | Eventos en la bitácora | Ingresar y salir en la app → `npx prisma studio` → tabla `audit_events`: `auth.login_succeeded`, `auth.logout`, `config.tenant_pack_applied` | [ ] |
| 6 | 1.5 | La bitácora no se puede editar | En Prisma Studio, intentar editar un evento → la base lo rechaza | [ ] |
| 7 | 1.5 | Prueba de sabotaje de solo inserción | Comentar en `src/server/tenant-db.ts` la restricción sobre `AuditEvent` → `npm run test` debe fallar → deshacer | [ ] |

Guía general: `docs/pasos/guia-revisar-tests.md`.
