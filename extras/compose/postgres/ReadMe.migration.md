# Migrationen mit drizzle-kit

Das Schema steht in `src/db/schema.mts`. Die Migrationen liegen unter `drizzle/`.
Alle Aufrufe erfolgen im Projektverzeichnis, die Datenbank muss laufen und das
Zertifikat kopiert sein (siehe `ReadMe.md`).

## Neue Migration erzeugen

Nach einer Aenderung am Schema:

```shell
    pnpm exec drizzle-kit generate
```

Dieselbe Aenderung wird in `src/config/postgresql/create-table.sql` nachgezogen,
weil die Testdaten mit diesem Skript neu geladen werden.

## Migrationen in einer leeren Datenbank ausfuehren

```shell
    pnpm exec drizzle-kit migrate
```

Ein mit `docker compose up` angelegter Stand enthaelt das Schema bereits. Zum
Ausprobieren wird es vorher geloescht:

```shell
    cd extras/compose/postgres
    docker compose exec postgres psql -U postgres -d gast -c "DROP SCHEMA gast CASCADE"
```

## Schema aus der Datenbank lesen

`drizzle/schema.ts` und `drizzle/relations.ts` werden aus der laufenden Datenbank
erzeugt:

```shell
    pnpm exec drizzle-kit pull
```
