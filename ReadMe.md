# gast-hotel

Verwaltung von Hotelgästen als REST- und GraphQL-Service mit TypeScript, Hono,
Drizzle und PostgreSQL. Der Projektplan liegt unter GitHub Projects.

## Inhalt

- [Voraussetzungen](#voraussetzungen)
- [Vorbereitung der Installation](#vorbereitung-der-installation)
- [Werkzeuge prüfen](#werkzeuge-prüfen)
- [Pakete installieren und übersetzen](#pakete-installieren-und-übersetzen)
- [Einfacher Server (Hello World)](#einfacher-server-hello-world)
- [Konfiguration](#konfiguration)
- [Server mit TLS (HTTPS)](#server-mit-tls-https)
- [Verzeichnisstruktur und Schichten](#verzeichnisstruktur-und-schichten)
- [Statische Codeanalyse](#statische-codeanalyse)
- [Sicherheitslücken](#sicherheitslücken)
- [Docker](#docker)
- [Tests aufrufen](#tests-aufrufen)
- [Anmeldung und Zugriffsschutz](#anmeldung-und-zugriffsschutz)
- [GraphQL](#graphql)
- [Suche mit der Methode QUERY](#suche-mit-der-methode-query)
- [Health](#health)
- [Monitoring](#monitoring)
- [Lasttest](#lasttest)
- [AsciiDoctor und PlantUML](#asciidoctor-und-plantuml)
- [API-Dokumentation mit Typedoc](#api-dokumentation-mit-typedoc)
- [Empfohlene Code-Konventionen](#empfohlene-code-konventionen)
- [Port bereits belegt?](#port-bereits-belegt)

## Voraussetzungen

- Node.js als Laufzeit
- pnpm als Paketmanager und Task Runner (kein npm, kein Bun)
- Docker für PostgreSQL und Keycloak
- Visual Studio Code mit den empfohlenen Erweiterungen (siehe
  [ReadMe.vscode.md](ReadMe.vscode.md))
- Bruno für die REST- und GraphQL-Aufrufe
- k6 für die Lasttests

Die Anleitung ist für _Windows 11_. Für andere Betriebssysteme sind Anpassungen
notwendig.

## Vorbereitung der Installation

- Das Projekt _nicht_ in einem Pfad mit _Leerzeichen_ installieren. Viele
  JavaScript-Bibliotheken werden unter Linux entwickelt, dort benutzt man keine
  Leerzeichen in Pfaden. Das Projekt auch nicht auf dem _Desktop_ ablegen.
- Bei [GitHub](https://github.com) registrieren, falls man dort noch nicht
  registriert ist.

## Werkzeuge prüfen

In einer Shell sollten die folgenden Kommandos jeweils eine Version anzeigen:

```shell
node --version
pnpm --version
docker --version
k6 version
git --version
code --version
```

Die Erweiterungen für Visual Studio Code stehen in `.vscode/extensions.json`.
In VS Code erscheint beim Öffnen des Ordners der Hinweis, sie zu installieren.

## Pakete installieren und übersetzen

Im Projektverzeichnis in einer Shell:

```shell
pnpm install
pnpm tsc
```

`pnpm install` installiert die Pakete aus `package.json` und legt `pnpm-lock.yaml` an
(die Lock-Datei wird eingecheckt, `package-lock.json` gibt es nicht). `pnpm tsc` übersetzt
den TypeScript-Code nach `dist`. Die erlaubten Versionen von Node.js und pnpm stehen in
`package.json` unter `engines`.

## Einfacher Server (Hello World)

`src/index-hello.mts` ist ein minimaler Server mit Hono, der bei `GET /` ein JSON-Dokument
liefert:

```shell
pnpm run hello
```

Im Webbrowser unter `http://localhost:3000` erscheint `{"msg":"Hello World"}`. Mit
`<Strg>c` wird der Server beendet. `pnpm run hello` startet ihn im _Watch_-Modus, d.h. bei
Codeänderungen wird er automatisch neu gestartet.

## Konfiguration

Die Konfiguration steht in `src/config/config.toml` und wird mit _c12_ gelesen und mit _Zod_
geprüft. Fehlt ein Wert, gilt der Default aus `src/config/config.mts`, z.B. Port 3000. Die
Abschnitte sind `[server]`, `[db]`, `[keycloak]`, `[mail]` und `[log]`.

Umgebungsvariablen stehen in der Datei `.env`, die nicht eingecheckt wird. Als Vorlage dient
`.env.example`:

```shell
copy .env.example .env
```

Das Client Secret für Keycloak in `.env` ist ein Platzhalter und wird durch das echte Secret
aus Keycloak ersetzt.

## Server mit TLS (HTTPS)

Der Server `src/index.mts` läuft mit HTTPS (HTTP/2, TLS 1.3, durch `allowHTTP1` auch HTTP/1.1).
Zertifikat und privater Schlüssel liegen in `src/config/tls` und werden _nicht_ eingecheckt.
Jeder erzeugt sie einmalig selbst, hier als selbst-signiertes Zertifikat für `localhost`:

```shell
openssl req -x509 -newkey rsa:4096 -nodes -keyout src/config/tls/key.pem -out src/config/tls/certificate.crt -days 825 -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

Datenbank und Keycloak laufen dabei im Container, eingerichtet wie im Projekt `hotel`
(siehe `extras/compose/postgres/ReadMe.md` und `extras/compose/keycloak/ReadMe.md`). Einmalig
wird das Zertifikat der Datenbank kopiert:

```shell
cd extras/compose/backend
docker compose up -d
docker compose cp postgres:/var/lib/postgresql/19/docker/server.crt ../../../src/config/postgresql/server.crt
```

Danach `.env` anlegen (siehe oben, `DB_PASSWORD` und `DB_ADMIN_PASSWORD` wie in den
Passwortdateien), übersetzen und starten:

```shell
pnpm tsc
pnpm start
```

`pnpm run dev` startet den Server im _Watch_-Modus mit dem übersetzten Code, `pnpm run dev:ts`
mit dem TypeScript-Code direkt. `pnpm tsc` kopiert `config.toml` und die TLS-Dateien nach `dist`
(Skript `copy-resources`).

Der Aufruf prüft HTTPS und TLS 1.3. Wegen des selbst-signierten Zertifikats braucht `curl` die
Option `-k`:

```shell
curl -k --tlsv1.3 https://localhost:3000/admin/health/liveness
```

Als Antwort kommt `{"status":"up"}`. Ein Aufruf mit `http://` oder mit TLS 1.2 wird
abgelehnt.

## Verzeichnisstruktur und Schichten

Die Fachlichkeit steht im Ordner `src/gast`, aufgeteilt in Schichten. Jede Schicht kennt nur
die darunter liegende:

| Ordner                | Aufgabe                                                                      |
| --------------------- | ---------------------------------------------------------------------------- |
| `src/gast/router`     | HTTP: Requests entgegennehmen, Statuscodes und Header, Aufruf des Service    |
| `src/gast/validation` | Zod-Schemas für die Validierung der Eingabedaten                             |
| `src/gast/service`    | Fachlogik und DB-Zugriff mit Drizzle, DTOs, Fehlerklassen; ohne HTTP-Bezug   |
| `src/gast/graphql`    | GraphQL-Schnittstelle, ruft ebenfalls den Service auf                        |
| `src/db`              | Drizzle-Schema und Relations                                                 |
| `src/config`          | Konfiguration, DB-Verbindung, Pfade, TLS und SQL zum Neuladen der Testdaten  |
| `src/logger`          | Logger und Middleware für Antwortzeit und Request-Logging                    |
| `src/admin`           | Health-Endpunkte                                                             |
| `src/security`        | Anmeldung und Autorisierung (Keycloak)                                       |
| `src/mail`            | E-Mail-Versand                                                               |
| `src/monitoring`      | Metriken                                                                     |

`src/app.mts` verdrahtet Middleware und Router, `src/index.mts` startet den Server. Die
Basispfade der Routen stehen in `src/config/paths.mts`.

Es gibt keinen DI-Framework-Container. Singletons sind Module: ein ES-Modul wird nur einmal
ausgewertet, deshalb ist z.B. `db` aus `src/config/db.mts` oder der Logger aus
`src/logger/logger.mts` überall dieselbe Instanz, die per `import` hereinkommt. Die
Service-Funktionen sind einfache Funktionen; im Unit-Test wird `db` mit `vi.mock` ersetzt.

Der Hello-World-Server `src/index-hello.mts` bleibt als einfaches Beispiel erhalten, die
Anwendung selbst liefert z.B. `GET /gast/:id`.

## Statische Codeanalyse

### Oxlint

_Oxlint_ wird durch `oxlint.config.mts` konfiguriert (alle Regelkategorien sind Fehler,
Warnungen gelten ebenfalls als Fehler, die Typprüfung ist eingeschaltet) und durch folgende
Skripte ausgeführt:

```shell
pnpm run lint
pnpm run lint:fix
```

`lint:fix` behebt automatisch korrigierbare Befunde. Noch leere Platzhalter-Dateien enthalten
`export {};`, damit Oxlint sie als Modul erkennt; die jeweilige Aufgabe ersetzt diese Zeile
durch den echten Code.

### Oxfmt

_Oxfmt_ (statt _Prettier_) ist ein Formatierer, der durch `oxfmt.config.mts` konfiguriert wird
(einfache Anführungszeichen, abschließende Kommas; Einrückung und Zeilenlänge kommen aus
`.editorconfig`). Markdown-Dateien werden nicht formatiert.

```shell
pnpm run fmt
pnpm run fmt:check
```

`fmt` formatiert alle Dateien, `fmt:check` prüft nur und meldet Abweichungen. In VS Code
formatiert die Erweiterung _Oxc_ beim Speichern (siehe `.vscode/settings.json`).

### SonarQube

Siehe `extras\compose\sonarqube\ReadMe.md`. Kurz: Server mit `docker compose up` im Ordner
`extras\compose\sonarqube` starten, Token in `SONAR_TOKEN` setzen und mit `pnpm run sonar`
analysieren. Das Ergebnis steht unter `http://localhost:9000`. Der Token steht nicht im Repo.

---

## Sicherheitslücken

### pnpm outdated

`pnpm outdated` zeigt veraltete Pakete. Aktualisiert wurden die Patch- und Minor-Versionen.
Nicht aktualisiert wurden die Release Candidates (`hono`, `drizzle-orm`, `drizzle-kit`), die
neue Hauptversion von `@stylistic/eslint-plugin` und `tsrs`, weil sie nicht zusammen mit den
übrigen Paketen geprüft sind.

### pnpm audit

Mit dem Unterkommando `audit` von _pnpm_ werden die installierten Pakete auf bekannte
Sicherheitslücken geprüft. Wenn man nur die `dependencies` aus `package.json` berücksichtigen
möchte, ergänzt man die Option `--prod`:

```shell
pnpm audit
pnpm audit --prod
```

Beide Aufrufe melden aktuell keine bekannte Lücke.

### OWASP Dependency Check

Mit _OWASP Dependency Check_ werden die installierten Pakete mit den _CVE_-Nummern der
NIST-Datenbank (NVD) abgeglichen. Das Skript `scripts\dependency-check.mts` ruft das Werkzeug
mit den passenden Optionen auf und schreibt den Bericht nach `dependency-check-report.html`
(wird nicht eingecheckt). Voraussetzung ist eine Java-Installation.

Das Skript liest seine Einstellungen aus Umgebungsvariablen, im Repo steht kein Schlüssel:

- `DEPENDENCY_CHECK_HOME`: Verzeichnis des Werkzeugs mit dem Unterordner `bin`; ohne die
  Variable muss `dependency-check` im `PATH` stehen
- `DEPENDENCY_CHECK_DATA`: Verzeichnis für die NVD-Daten (optional)
- `NVD_API_KEY`: eigener API Key von https://nvd.nist.gov/developers/request-an-api-key. Ohne
  Key dauert die Aktualisierung der NVD-Daten sehr lange.

```shell
node scripts/dependency-check.mts
node scripts/dependency-check.mts --noupdate
```

Mit `--noupdate` werden die vorhandenen NVD-Daten ohne Aktualisierung benutzt. Der Lauf dauert
einige Minuten. Funde, die ein Fehlalarm sind, werden mit Begründung in
`scripts\dependency-check-suppression.xml` eingetragen; aktuell gibt es keine. Der
`pnpm`-Analyzer des Werkzeugs ist abgeschaltet, weil `pnpm audit` separat läuft (siehe oben).
Die Bewertung des letzten Laufs steht in `extras/doc/dependency-check.md`. Der Workflow
`.github/workflows/dependency-check.yml` wiederholt die Prüfung wöchentlich.

## Docker

Das gesamte System (Appserver, PostgreSQL, Keycloak, Mailserver) startet mit `docker compose up`
in `extras/compose/gast`, siehe dort `ReadMe.md`. Das Image allein wird mit
`docker buildx bake` gebaut.

Fuer die Entwicklung auf dem eigenen Rechner nur die Datenbank starten und ihr
Zertifikat kopieren, siehe `extras/compose/postgres/ReadMe.md`.

Das Image wird auf Luecken geprueft mit:

```shell
docker scout cves gast-hotel:local
```

Der Workflow `.github/workflows/docker.yml` baut das Image, startet damit das
Gesamtsystem und ruft Docker Scout auf, sobald die Secrets `DOCKERHUB_USERNAME` und
`DOCKERHUB_TOKEN` im Repository angelegt sind.

## Tests aufrufen

Die Unit-Tests brauchen weder Server noch Datenbank:

```shell
pnpm test
pnpm run test:coverage
```

Für die Integrationstests muss die Datenbank laufen und der Server mit
`NODE_ENV=development` gestartet sein. Keycloak darf _nicht_ laufen, weil die Tests auf
demselben Port ein eigenes Mock-Keycloak starten (`test/integration/mock-keycloak.mts`).
Der Server merkt sich dessen Schlüssel, deshalb vor jedem Durchlauf neu starten.

```shell
pnpm tsc
pnpm start
# in einer zweiten Shell
pnpm run test:integration
```

Die Aufrufe mit _Bruno_ stehen in `extras/bruno/gast`, siehe dort `ReadMe.md`.

## Anmeldung und Zugriffsschutz

Der Server holt Tokens bei Keycloak und prueft sie mit _jose_ (Signatur, Aussteller,
Audience, Ablauf):

| Aufruf              | Ergebnis                                            |
| ------------------- | --------------------------------------------------- |
| `QUERY /auth/token` | Tokens zu `username` und `password`, sonst 401      |
| `GET /auth/me`      | Benutzername und Rollen zum Bearer-Token, sonst 401 |

Die Middleware `rolesRequired` (`src/security/roles-required.mts`) schuetzt die
Endpunkte. Ohne gueltigen Token ist die Antwort 401, ohne passende Rolle 403:

| Zugriff                                  | Rollen          |
| ---------------------------------------- | --------------- |
| `GET /gast`, `GET /gast/:id`             | `gast`, `admin` |
| `QUERY /gast`                            | `gast`, `admin` |
| `POST`, `PUT`, `DELETE /gast`            | `admin`         |
| `POST /dev/db_populate`                  | `admin`         |
| GraphQL `gast`, `gaeste`                 | `gast`, `admin` |
| GraphQL `create`, `update`, `delete`     | `admin`         |

## GraphQL

`POST /graphql` bietet die Queries `gast` und `gaeste` sowie die Mutationen `create`,
`update`, `delete` und `token`. Nur `token` geht ohne Anmeldung.

## Suche mit der Methode QUERY

Neben `GET /gast?nachname=...` gibt es `QUERY /gast` mit den Suchparametern als JSON im
Body, z.B. `{ "nachname": "ecke", "size": 2 }`.

## Health

`GET /admin/health/liveness` liefert 200, solange der Server laeuft.
`GET /admin/health/readiness` prueft zusaetzlich die Datenbank und liefert bei Ausfall
503.

## Monitoring

`GET /prometheus` liefert die Metriken fuer Prometheus. Prometheus und Grafana starten
mit `docker compose up` in `extras/compose/prometheus-grafana`, siehe dort `ReadMe.md`.

## Lasttest

`pnpm run k6` fuehrt den Lasttest mit [k6](https://k6.io) aus, siehe
`test/lasttest/ReadMe.md`.

## AsciiDoctor und PlantUML

Das Projekthandbuch `extras/doc/projekthandbuch.adoc` wird mit

```shell
pnpm run asciidoctor
```

nach `extras/doc/html` erzeugt. Die Diagramme rendert [Kroki](https://kroki.io), dafuer
ist eine Internet-Verbindung noetig. Hinweise zur Vorschau stehen in
`extras/doc/ReadMe.md`.

## API-Dokumentation mit Typedoc

```shell
pnpm run typedoc
```

Das Ergebnis steht in `extras/doc/api`. Typedoc laeuft noch nicht mit der
TypeScript-7-Beta und wird deshalb getrennt mit TypeScript 6 aufgerufen.

## Empfohlene Code-Konventionen

In Anlehnung an die
[Guidelines von TypeScript](https://github.com/Microsoft/TypeScript/wiki/Coding-guidelines):

- Klassennamen mit PascalCase
- Union-Types (mit Strings) statt Enums
- Attribute und Funktionen mit camelCase
- Interfaces _nicht_ mit vorangestelltem _I_
- Arrow-Functions statt `function()`
- `undefined` verwenden und nicht `null`
- Geschweifte Klammern bei if-Anweisungen

## Port bereits belegt?

Falls der Server nicht startet, weil z.B. der Port `3000` belegt ist, kann man in der
PowerShell den Prozess ermitteln und beenden:

```powershell
Get-NetTCPConnection -LocalPort 3000 -State Listen
Stop-Process -Id <Prozess-ID>
```
