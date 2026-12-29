#!/usr/bin/env bash
# CI only. Exercise startup against a disposable copy of the old schema.
set -eu
test "${GITHUB_ACTIONS:-}" = true
docker compose stop app
docker compose exec -T db psql -v ON_ERROR_STOP=1 -U nova -d nova <<'SQL'
CREATE DATABASE upgrade_test;
\connect upgrade_test
CREATE TABLE "Entries" ("Id" uuid PRIMARY KEY,"Kind" text,"Owner" text,"Name" text,"Amount" numeric,"Updated" timestamptz,"Stage" text,"Company" text,"Email" text);
INSERT INTO "Entries" VALUES (gen_random_uuid(),'leads','fixture','Preserved',0,now(),'New',NULL,NULL);
SQL
docker compose run -d --name nova-upgrade -e "ConnectionStrings__Crm=Host=db;Database=upgrade_test;Username=nova;Password=$DB_PASSWORD" app
trap 'docker rm -f nova-upgrade' EXIT
for n in {1..30}; do
  if docker compose exec -T db psql -U nova -d upgrade_test -Atc 'SELECT "Name" FROM "Entries" WHERE "AccountId" IS NULL' | grep -qx Preserved; then
    exit 0
  fi
  sleep 1
done
exit 1
