# PostgreSQL mit Docker Compose

## Passwoerter anlegen

Die Passwoerter werden als Docker Secrets aus zwei Dateien gelesen. Beide
stehen in `.gitignore` und werden einmalig lokal angelegt:

| Datei               | Benutzer               | in der eigenen `.env` |
| ------------------- | ---------------------- | --------------------- |
| `password.txt`      | `postgres` (Superuser) | `DB_ADMIN_PASSWORD`   |
| `password-gast.txt` | `gast` (Anwendung)     | `DB_PASSWORD`         |

```shell
    cd extras/compose/postgres
    echo <Passwort fuer postgres> > password.txt
    echo <Passwort fuer gast> > password-gast.txt
```

## Starten und stoppen

```shell
    docker compose up -d
    docker compose down
```

Beim ersten Start mit leerem Volume passiert automatisch:

1. `tls-init` erzeugt ein selbstsigniertes Zertifikat im Volume `pg_tls`.
2. Der Benutzer `gast`, das Schema `gast`, die Tabellen und die Testdaten werden
   angelegt.
3. Verbindungen ueber das Netzwerk sind nur noch mit TLS 1.3 moeglich.

Die Skripte laufen nicht erneut. Fuer einen kompletten Neuaufbau, oder wenn ein
Volume aus einem frueheren Stand existiert: `docker compose down -v`.

## Zertifikat fuer den Server auf dem eigenen Rechner

Der Appserver prueft das Zertifikat der Datenbank. Nach dem ersten Start (und nach
jedem `down -v`) wird es deshalb ins Projekt kopiert:

```shell
    docker compose cp postgres:/tls/server.crt ../../../src/config/postgresql/server.crt
```

## Image

Verwendet wird das offizielle Image `postgres:18-trixie`, abgesichert durch einen
Benutzer ohne Root-Rechte, `cap_drop: [ALL]`, `no-new-privileges`, `scram-sha-256`
und einen nur lokal erreichbaren Port. Das Hardened Image `dhi.io/postgres` setzt
eine Anmeldung bei `dhi.io` voraus und ist deshalb nicht voreingestellt.
