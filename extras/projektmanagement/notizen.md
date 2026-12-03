# Notizen

Notizen und Entscheidungen zum Projekt. Neue Einträge oben ergänzen, jeweils mit Datum.

## Verlauf

### 03.12.2026

- PostgreSQL und Keycloak so wie im Projekt `hotel`, mit denselben Docker-Volumes
  und Testdaten. Private Schluessel und Passwoerter liegen nicht im Repo.
- Rollen in Keycloak: `admin` und `gast`.
- Validierung an das Python-Projekt angeglichen (u.a. Treuestufe 1 bis 9,
  Nachname-Muster, Benutzername nur beim Neuanlegen).
- Laufzeit-Image: distroless statt `dhi.io`, weil dafuer keine Anmeldung noetig ist.
- Dependency Check: keine Funde, Bewertung in `extras/doc/dependency-check.md`.

### 02.12.2026

- REST-Schnittstelle mit Suche, Neuanlegen, Aendern und Loeschen, Fehler als
  Problem Details.
- Bruno-Collection, Integrationstests, CI und erstes Dockerfile.

### 01.12.2026

- Server mit TLS, Logging, Middleware, PostgreSQL mit Docker Compose und Drizzle.

### 30.11.2026

- Entwicklungsumgebung, ER-Diagramm, Use Cases und Projektorganisation.

### 25.11.2026

- Projektstruktur angelegt.

## Entscheidungen

- **Technik:** TypeScript mit Node.js als Laufzeit, Hono für die REST-Schnittstelle,
  Drizzle als OR-Mapper für PostgreSQL, Zod für die Validierung.
- **Paketmanager:** pnpm (kein npm, kein Bun). pnpm ist auch der Task Runner.
- **Fachlichkeit:** Gast mit Adresse und Buchungen, wie im bisherigen Python-Projekt
  (FastAPI). Das ER-Diagramm steht in `extras/doc/ER-Diagramm.plantuml`.
- **Reihenfolge:** Die Phasen im Projektplan folgen der Vorgehensweise aus dem Beispiel: erst
  der einfache Server, dann Codeanalyse, Architektur, Datenbank, Tests, Docker, Keycloak,
  GraphQL, Monitoring und Dokumentation.
- **Dokumentation:** AsciiDoctor mit PlantUML in `extras/doc`.

## Projektorganisation

- Projektplan: GitHub Projects (öffentlich), jede Aufgabe ist ein Issue, jede Phase ein
  Meilenstein im Repo.
- Zeiterfassung: Excel-Datei `extras/projektmanagement/Zeiterfassung.xlsx`, eine Zeile je
  Tätigkeit mit Datum, Person, Issue und Dauer.
- Pro Aufgabe ein Commit, in der Reihenfolge der Issues.

## Offene Fragen

- Secrets fuer Docker Hub (Docker Scout) und den NVD API Key im Repository anlegen.

## Werkzeuge und Versionen

- Node.js, pnpm, Docker, k6 und VS Code sind installiert (Versionen siehe `ReadMe.md`).
- Bruno wird als Anwendung benutzt, ohne Oberflaeche mit `pnpm dlx @usebruno/cli`.
