#!/bin/sh
# Uygulama kullanıcısı yalnız veri okuyup yazar; tablo oluşturamaz, superuser değildir.
set -e
psql -v ON_ERROR_STOP=1 -U postgres -d "$POSTGRES_DB" -v pw="$APP_DB_PASSWORD" <<'SQL'
CREATE ROLE mestar_app LOGIN PASSWORD :'pw';
GRANT CONNECT ON DATABASE mestar TO mestar_app;
GRANT USAGE ON SCHEMA public TO mestar_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mestar_app;
SQL
