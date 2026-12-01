# Drizzle: Schema und Relations

`drizzle/schema.ts` und `drizzle/relations.ts` werden von drizzle-kit
**generiert** und nicht von Hand editiert. Die Dateien unter `src/db/` sind
die von Hand gepflegte, fachliche Variante davon (eigene Namen, `.mts`,
`.defaultNow()` statt `sql\`now()\``, benannte Imports statt Namespace-Import).

## Workflow bei einer Schemaänderung

1. `src/db/schema.mts` anpassen (Tabellen, Spalten, Constraints).
2. Migration erzeugen und einspielen:

    ```shell
        pnpm exec drizzle-kit generate
        pnpm exec drizzle-kit migrate
    ```

3. `drizzle/schema.ts` und `drizzle/relations.ts` sind danach aktuell
   (generiert aus `src/db/schema.mts`, siehe `drizzle.config.ts`).
4. Falls nötig: `src/db/relations.mts` passend zu den neuen Tabellen/Spalten
   nachziehen (1:1 über `rel.one.xTable()` ohne `from`/`to` auf der
   Elternseite + `unique` auf der FK-Spalte, 1:n über `rel.many.xTable()`
   auf der "einen" Seite und `rel.one.xTable({ from, to })` auf der
   "vielen" Seite).

## Alternativer Weg: aus einer laufenden DB ableiten

Existiert die DB schon (z.B. per Hand oder per SQL-Skript angelegt), kann
man stattdessen reflektieren statt zu generieren:

```shell
    pnpm exec drizzle-kit pull
```

Das erzeugt `drizzle/schema.ts`/`drizzle/relations.ts` direkt aus der DB;
danach wie oben nach `src/db/` übernehmen und aufräumen (Variablennamen
`xInBuch` → `xTable`, Schema-Variable → `gastSchema`,
`.default(sql\`now()\`)` → `.defaultNow()`, Namespace-Import →
benannte Imports).
