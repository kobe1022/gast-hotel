# Lasttest mit k6

Aaron Stief

## Voraussetzung

Der Server muss laufen (`pnpm start` bzw. `pnpm run dev`, siehe Haupt-`ReadMe.md`)
und erreichbar sein, inklusive echtem Keycloak (#40/#41). [k6](https://k6.io)
muss installiert sein.

## Testdaten anlegen

Die Seed-Daten enthalten nur 7 Gäste, damit das Szenario "suche" sinnvolle
Ergebnisse liefert, vorher mehr Gäste anlegen:

```shell
node --env-file=.env scripts/generate-load.mts 500
```

Legt 500 Gäste über die REST-Schnittstelle an (Anmeldung als `admin`/`p`,
anpassbar über `LOAD_USERNAME`/`LOAD_PASSWORD`/`BASE_URL`).

## Lasttest starten

```shell
pnpm run k6
```

Zwei Szenarien laufen parallel:

- **suche**: `GET /gast` mit zufälligen Suchparametern (Nachname oder Ort)
- **anlegen**: `POST /gast` mit eindeutigen, zufällig erzeugten Gästen

Anpassbar über Umgebungsvariablen: `BASE_URL`, `LOAD_USERNAME`,
`LOAD_PASSWORD`, `SUCHE_VUS`, `ANLEGEN_VUS`, `DAUER` (z.B. `DAUER=1m k6 run
test/lasttest/script.ts`).

Schwellenwerte: 95% der Anfragen unter 500ms (`http_req_duration`), mindestens
95% aller Prüfungen (`checks`) erfolgreich.

## Ergebnis

<!-- Nach einem Lauf gegen den echten Server (mit Keycloak und PostgreSQL)
hier die Ausgabe von "pnpm run k6" einfuegen, insbesondere
"http_req_duration" und "checks". -->
