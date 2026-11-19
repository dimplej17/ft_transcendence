#!/bin/sh
set -eu

: "${POSTGRES_EXPORTER_USER:?set POSTGRES_EXPORTER_USER}"
: "${POSTGRES_EXPORTER_PASSWORD:?set POSTGRES_EXPORTER_PASSWORD}"

psql --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  --set=ON_ERROR_STOP=1 \
  --set=monitor_user="$POSTGRES_EXPORTER_USER" \
  --set=monitor_password="$POSTGRES_EXPORTER_PASSWORD" <<'SQL'
SELECT format('CREATE ROLE %I WITH LOGIN PASSWORD %L', :'monitor_user', :'monitor_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'monitor_user')
\gexec

ALTER ROLE :"monitor_user" WITH LOGIN PASSWORD :'monitor_password';
GRANT pg_monitor TO :"monitor_user";
GRANT CONNECT ON DATABASE postgres TO :"monitor_user";
SQL
