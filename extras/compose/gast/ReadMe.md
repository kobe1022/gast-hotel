# Gesamtsystem mit Docker Compose

Gestartet werden der Appserver, PostgreSQL, Keycloak und der Mailserver Mailpit.

## Vorbereitung

1. PostgreSQL und Keycloak sind eingerichtet (dieselben Volumes wie im Projekt
   `hotel`), siehe `../postgres/ReadMe.md` und `../keycloak/ReadMe.md`.
2. Das externe Volume `mailpit` wird nicht gebraucht, Compose legt eines an.
3. Nicht eingecheckte Dateien: `.env` in diesem Verzeichnis mit

   ```text
   DB_PASSWORD=<Passwort des DB-Benutzers gast>
   DB_ADMIN_PASSWORD=<Passwort des DB-Benutzers postgres>
   CLIENT_SECRET=<Client Secret von python-client>
   ```

   Mit `populate = true` in `config.toml` laedt der Server bei jedem Start die
   Testdaten neu. Dafuer braucht er `DB_ADMIN_PASSWORD`.

   außerdem `src/config/tls/key.pem` mit `certificate.crt` und
   `src/config/postgresql/server.crt`, siehe ReadMe im Projektverzeichnis.

## Starten und stoppen

```shell
    cd extras/compose/gast
    docker compose up
    docker compose down
```

| Adresse                          | Inhalt                      |
| -------------------------------- | --------------------------- |
| `https://localhost:3000/gast`    | REST-Schnittstelle          |
| `https://localhost:8843`         | Keycloak                    |
| `http://localhost:8025`          | empfangene Mails in Mailpit |

Nach Aenderungen am Code: `docker compose up --build`.
