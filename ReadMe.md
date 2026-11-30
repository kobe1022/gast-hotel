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
