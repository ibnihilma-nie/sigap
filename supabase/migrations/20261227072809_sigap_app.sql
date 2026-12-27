-- Vercel has its own login. This is not an API role, table owner or schema owner.
-- Set its password privately during provisioning, never in a migration.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='sigap_app') THEN
    CREATE ROLE sigap_app LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
  END IF;
END $$;
GRANT USAGE ON SCHEMA sigap TO sigap_app;
GRANT SELECT ON ALL TABLES IN SCHEMA sigap TO sigap_app;
GRANT INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA sigap TO sigap_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA sigap TO sigap_app;
DO $$
DECLARE
  item text;
BEGIN
  FOREACH item IN ARRAY ARRAY['schools','users','sessions','chats','reports','materials','settings',
    'schedules','reflections','consultations','enrollments','upload_parts','rate_limits']
  LOOP
    EXECUTE format('CREATE POLICY sigap_server ON sigap.%I FOR ALL TO sigap_app USING (true) WITH CHECK (true)',item);
  END LOOP;
END $$;
