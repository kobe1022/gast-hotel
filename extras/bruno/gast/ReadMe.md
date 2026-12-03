# Hinweise zu Bruno

Die Collection `extras/bruno/gast` enthält die Aufrufe für die REST- und die
GraphQL-Schnittstelle des Servers. _Bruno_ gibt es als Desktop-App und als Erweiterung für Visual Studio Code.

## Collection öffnen

In Bruno im Menü _Open Collection_ den Ordner `extras/bruno/gast` auswählen und als
Environment `gast` benutzen. Die Basis-URL steht in `opencollection.yml`
(`https://localhost:3000`).

## Selbst-signiertes Zertifikat

Der Server benutzt ein selbst-signiertes Zertifikat (siehe ReadMe im Projektverzeichnis).
Deshalb muss in Bruno unter _Preferences_ > _General_ die Überprüfung des Zertifikats
ausgeschaltet werden (_SSL/TLS Certificate Verification_) oder das Zertifikat als _CA
Certificate_ eingetragen werden.

## Aufrufe

| Ordner                     | Inhalt                                                           |
| -------------------------- | ---------------------------------------------------------------- |
| `Admin/Health`             | Liveness und Readiness                                           |
| `REST/Suche mit ID`        | GET mit ID: 200 mit ETag, 304 mit If-None-Match, 404             |
| `REST/Suche mit Queryparameter` | GET mit Suchparametern und Paging                           |
| `REST/Neuanlegen`          | POST: 201 mit Location-Header, 422 bei ungültigen Daten, 400     |
| `REST/Aendern`             | PUT mit If-Match: 204, 412 (alte Version), 428 (ohne If-Match), 422 |
| `REST/Loeschen`            | DELETE: immer 204                                                |
| `Dev`                      | Testdaten neu laden                                              |
| `Keycloak`                 | Access Token direkt von Keycloak                                 |
| `Anmeldung`                | Token ueber den eigenen Server, gueltig und ungueltig            |
| `GraphQL/Query`            | Gast mit ID, Suche, Fehlerfaelle                                 |
| `GraphQL/Token`            | Tokens fuer `admin` und `gast`                                   |
| `GraphQL/Mutation admin`   | Neuanlegen, ungueltige Daten, ohne und mit falschem Token        |
| `GraphQL/Mutation gast`    | Neuanlegen ist verboten                                          |

Die Aufrufe zu Prometheus kommen mit der jeweiligen Aufgabe hinzu.

Fuer den Ordner `Keycloak` steht das Client Secret in der Datei `.env` in diesem
Verzeichnis (wird nicht eingecheckt): `CLIENT_SECRET=...`

## Reihenfolge und Testdaten

Die Aufrufe in `REST/Aendern` und `REST/Loeschen` verändern die Daten: Nach `Gast 20
aendern` hat der Gast die Version 1, nach `Gast 70 loeschen` gibt es diesen Gast nicht
mehr. Vor einem weiteren Durchlauf deshalb `Dev/DB neu laden` aufrufen. Bei einem
Durchlauf der ganzen Collection geschieht das am Ende automatisch. Der Server muss dafür
mit `NODE_ENV=development` laufen und `populate = true` im Abschnitt `[db]` von
`src/config/config.toml` haben.

Ohne Oberfläche läuft die Collection so:

```shell
    cd extras/bruno/gast
    pnpm dlx @usebruno/cli run -r --env gast --insecure
```

Die Aufrufe zum Neuanlegen erzeugen bei jedem Lauf neue E-Mail-Adressen und
Benutzernamen.
