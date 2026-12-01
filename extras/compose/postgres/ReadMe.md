# PostgreSQL mit Docker Compose

Das Passwort fuer den Superuser `postgres` wird als Docker Secret aus der
Datei `password.txt` gelesen, nicht als Klartext-Umgebungsvariable. Diese
Datei ist in `.gitignore` eingetragen und muss lokal einmalig angelegt
werden, mit demselben Wert wie `DB_ADMIN_PASSWORD` in der eigenen `.env`:

```shell
    echo p > extras/compose/postgres/password.txt
```

Starten und stoppen:

```shell
    docker compose up -d
    docker compose down
```

TLS fuer die DB-Verbindung ist hier noch nicht konfiguriert; `config.mts`
sieht dafuer bereits Felder vor (`db.cert`, `db.tlsMinVersion`,
`db.tlsMaxVersion`), die erst mit einem spaeteren Schritt genutzt werden.
