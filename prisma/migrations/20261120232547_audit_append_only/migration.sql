-- Spec 1.5, regla 3: audit_events es de SOLO INSERCIÓN (segunda barrera).
--
-- La primera barrera es tenantDb (rechaza update/upsert/delete sobre AuditEvent).
-- Este trigger rechaza UPDATE y DELETE aunque alguien use SQL directo o el
-- cliente Prisma base. Es un trigger FOR EACH ROW: NO se dispara con TRUNCATE,
-- que solo usan los tests (tests/setup.ts) y el reinicio de desarrollo.
--
-- SQL escrito a mano: Prisma no modela triggers en schema.prisma.

CREATE FUNCTION audit_events_append_only() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- Código por defecto (P0001 raise_exception): Prisma muestra el mensaje tal
  -- cual. Con restrict_violation lo traduciría como error de clave foránea.
  RAISE EXCEPTION 'audit_events es de solo inserción: % no permitido', TG_OP;
END;
$$;

CREATE TRIGGER audit_events_append_only
  BEFORE UPDATE OR DELETE ON audit_events
  FOR EACH ROW
  EXECUTE FUNCTION audit_events_append_only();
