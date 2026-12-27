#!/usr/bin/env bash
# Tests the access rules on a throwaway database. Needs a Postgres server where you are
# a superuser (set PGHOST, PGUSER... as usual). Never touches an existing database.
set -euo pipefail
cd "$(dirname "$0")/.."
db="dops_rules_test_$$"
if [ -n "$(psql -XAtd postgres -c "select 1 from pg_roles where rolname in ('anon', 'authenticated')")" ]; then
  echo "This server already has Supabase roles. Use an empty Postgres server." >&2
  exit 1
fi
createdb "$db"
trap 'dropdb --if-exists "$db"; psql -qd postgres -c "drop role if exists anon, authenticated"' EXIT
run() { psql -v ON_ERROR_STOP=1 -qXAt -d "$db" -f "$1"; }

run tests/setup.sql
run 1-share-functions.sql
run 2-access-rules.sql
run 2-access-rules.sql > /dev/null   # running it again must be harmless
run tests/rules.sql > /dev/null
run undo-access-rules.sql
run tests/undo.sql
run 2-access-rules.sql > /dev/null   # and it can be applied again after an undo
run tests/rules.sql > /dev/null 2>&1
echo "All access rule checks passed"
