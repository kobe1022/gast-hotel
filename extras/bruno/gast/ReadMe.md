# Hinweise zu Bruno

Die Collection `extras/bruno/gast` enthält die Aufrufe für die REST-Schnittstelle des
Servers. _Bruno_ gibt es als Desktop-App und als Erweiterung für Visual Studio Code.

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

Die Aufrufe zu Token, Keycloak, GraphQL und Prometheus kommen mit den jeweiligen
Aufgaben hinzu.

## Reihenfolge und Testdaten

Die Aufrufe in `REST/Aendern` und `REST/Loeschen` verändern die Daten: Nach `Gast 1000
aendern` hat der Gast die Version 1, nach `Gast 1002 loeschen` gibt es diesen Gast nicht
mehr. Vor einem weiteren Durchlauf deshalb `Dev/DB neu laden` aufrufen. Bei einem
Durchlauf der ganzen Collection geschieht das am Ende automatisch. Der Server muss dafür
mit `NODE_ENV=development` laufen und `populate = true` im Abschnitt `[db]` von
`src/config/config.toml` haben.

Ohne Oberfläche läuft die Collection so:

```shell
    cd extras/bruno/gast
    pnpm dlx @usebruno/cli run -r --env gast --insecure
```

Bei `Neuer Gast` erzeugt Bruno mit `{{$randomEmail}}` bei jedem Aufruf eine neue
E-Mail-Adresse.
