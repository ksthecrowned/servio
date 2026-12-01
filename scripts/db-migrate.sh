#!/usr/bin/env bash
# Applies pending files from supabase/migrations/ to a live Postgres.
# Tracks progress in supabase_migrations.schema_migrations (CLI-compatible).
#
#   DATABASE_URL=postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres bun run db:migrate
#
# First time on an already-migrated project (empty tracking table):
#   bun run db:migrate --baseline
# then future runs only apply new files.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"

if [[ -z "${DATABASE_URL:-}" && -f "$root/.env.local" ]]; then
  line="$(grep -E '^DATABASE_URL=' "$root/.env.local" | tail -n1 | sed 's/\r$//' || true)"
  if [[ -n "$line" ]]; then
    DATABASE_URL="${line#DATABASE_URL=}"
    DATABASE_URL="${DATABASE_URL#\"}"
    DATABASE_URL="${DATABASE_URL%\"}"
    DATABASE_URL="${DATABASE_URL#\'}"
    DATABASE_URL="${DATABASE_URL%\'}"
    export DATABASE_URL
  fi
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Set DATABASE_URL (Supabase → Project Settings → Database → URI), e.g. in .env.local" >&2
  exit 1
fi

baseline=0
for arg in "$@"; do
  case "$arg" in
    --baseline) baseline=1 ;;
    -h|--help)
      sed -n '2,12p' "$0"
      exit 0
      ;;
    *)
      echo "Unknown argument: $arg" >&2
      exit 1
      ;;
  esac
done

psql_opts=(-v ON_ERROR_STOP=1 -q -X)
export PGOPTIONS="${PGOPTIONS:-} --client-min-messages=warning"

psql "$DATABASE_URL" "${psql_opts[@]}" <<'SQL'
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (
  version text primary key,
  statements text[],
  name text
);
SQL

applied=0
skipped=0
baselined=0

for migration in "$root"/supabase/migrations/*.sql; do
  [[ -f "$migration" ]] || continue
  base="$(basename "$migration" .sql)"
  version="${base%%_*}"
  name="${base#*_}"

  exists="$(
    psql "$DATABASE_URL" -At "${psql_opts[@]}" \
      -c "select 1 from supabase_migrations.schema_migrations where version = '${version//\'/\'\'}'"
  )"

  if [[ "$exists" == "1" ]]; then
    echo "skip     $base"
    skipped=$((skipped + 1))
    continue
  fi

  if [[ "$baseline" -eq 1 ]]; then
    echo "baseline $base"
    echo "WARNING: --baseline marks migrations as applied WITHOUT running them." >&2
    echo "         Only use when the schema is already complete; otherwise RPCs/tables will be missing." >&2
    psql "$DATABASE_URL" "${psql_opts[@]}" \
      -c "insert into supabase_migrations.schema_migrations (version, name) values ('${version//\'/\'\'}', '${name//\'/\'\'}')"
    baselined=$((baselined + 1))
    continue
  fi

  echo "migrate  $base"
  psql "$DATABASE_URL" "${psql_opts[@]}" --single-transaction -f "$migration"
  psql "$DATABASE_URL" "${psql_opts[@]}" \
    -c "insert into supabase_migrations.schema_migrations (version, name) values ('${version//\'/\'\'}', '${name//\'/\'\'}')"
  applied=$((applied + 1))
done

if [[ "$baseline" -eq 1 ]]; then
  echo "ok  baselined=$baselined skipped=$skipped"
else
  echo "ok  applied=$applied skipped=$skipped"
fi
