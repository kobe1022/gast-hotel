# Notizen

Notizen und Entscheidungen zum Projekt. Neue Einträge oben ergänzen, jeweils mit Datum.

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

- Welche Rollen gibt es in Keycloak (ADMIN, USER, GAST)?
- Welche Lizenz bekommt das Projekt?

## Werkzeuge und Versionen

- Node.js, pnpm, Docker, k6 und VS Code sind installiert (Versionen siehe `ReadMe.md`).
- Bruno wird als Anwendung benutzt, das Kommandozeilenwerkzeug `bru` ist nicht installiert.
