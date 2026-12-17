#!/usr/bin/env bash
# Иштетүү: PGHOST=... PGPORT=... PGUSER=... bash supabase/tests/run.sh
# Ар бир тест өзүнүн таза базасында (Supabase схемалары stub.sql менен туураланат).
set -euo pipefail
cd "$(dirname "$0")/.."
run() { # аты, файлдар...
  local db="t_$1"; shift
  dropdb --if-exists "$db"; createdb "$db"
  psql -d "$db" -v ON_ERROR_STOP=1 -q -t -A $(for f in "$@"; do printf -- '-f %s ' "$f"; done) | grep -v '^$'
}
run rls tests/stub.sql migrations/20261216_homework.sql tests/rls_test.sql
run feedback tests/stub.sql migrations/20261216_homework.sql migrations/20261217_feedback_rating.sql tests/helpers.sql tests/feedback_rating_test.sql
run name tests/stub.sql migrations/20261216_homework.sql migrations/20261217_feedback_rating.sql migrations/20261218_update_name.sql tests/helpers.sql tests/name_test.sql
