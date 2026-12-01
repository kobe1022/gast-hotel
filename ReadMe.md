# gast-hotel

Verwaltung von Hotelgästen als REST- und GraphQL-Service mit TypeScript, Hono,
Drizzle und PostgreSQL. Das Projekt ist im Aufbau; der Projektplan liegt unter
GitHub Projects.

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
Abschnitte sind `[server]`, `[db]`, `[keycloak]`, `[mail]` und `[log]`; sie werden erst mit den
jeweiligen Aufgaben benutzt.

Umgebungsvariablen stehen in der Datei `.env`, die nicht eingecheckt wird. Als Vorlage dient
`.env.example`:

```shell
copy .env.example .env
```

Das Client Secret für Keycloak in `.env` ist ein Platzhalter und wird nach dem Einrichten von
Keycloak durch das echte Secret ersetzt.

## Server mit TLS (HTTPS)

Der Server `src/index.mts` läuft mit HTTPS (HTTP/2, TLS 1.3, durch `allowHTTP1` auch HTTP/1.1).
Zertifikat und privater Schlüssel liegen in `src/config/tls` und werden _nicht_ eingecheckt.
Jeder erzeugt sie einmalig selbst, hier als selbst-signiertes Zertifikat für `localhost`:

```shell
openssl req -x509 -newkey rsa:4096 -nodes -keyout src/config/tls/key.pem -out src/config/tls/certificate.crt -days 825 -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
```

Danach `.env` anlegen (siehe oben), übersetzen und starten:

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
curl -k --tlsv1.3 https://localhost:3000/
```

Als Antwort kommt `{"msg":"Hello World"}`. Ein Aufruf mit `http://` oder mit TLS 1.2 wird
abgelehnt.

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

Beide Aufrufe melden aktuell keine bekannte Lücke. Die Lücke GHSA-g3hv-75wg-m249 in `minimatch`
(ein Paket von `typedoc`) ist durch den Eintrag `overrides` in `pnpm-workspace.yaml` behoben.
