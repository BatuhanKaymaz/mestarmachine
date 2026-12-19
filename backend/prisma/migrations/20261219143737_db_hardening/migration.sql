-- Uygulama kullanıcısının yetkileri en aza indirilir.
REVOKE UPDATE, DELETE, TRUNCATE ON "AuditLog" FROM mestar_app;

DO $$
DECLARE db text := current_database();
BEGIN
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL ON public._prisma_migrations FROM mestar_app;
  END IF;
  EXECUTE format('REVOKE ALL ON DATABASE %I FROM PUBLIC', db);
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO mestar_app', db);
  EXECUTE format('ALTER ROLE mestar_app IN DATABASE %I SET statement_timeout = %L', db, '10s');
  EXECUTE format('ALTER ROLE mestar_app IN DATABASE %I SET idle_in_transaction_session_timeout = %L', db, '10s');
END $$;

ALTER ROLE mestar_app CONNECTION LIMIT 40;
