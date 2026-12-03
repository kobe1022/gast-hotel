# Hinweise zu Keycloak als "Authorization Server"

> **Schon im Projekt `hotel` eingerichtet?** Dann sind die Volumes `kc_data` und
> `kc_tls` sowie die Datenbank `keycloak` fertig und werden hier unveraendert
> benutzt (Realm `python`, Client `python-client`). Es genuegt `docker compose up`
> und das Client Secret in `.env` einzutragen, siehe [Client Secret](#client-secret).

Benjamin Köken und Aaron Stief

## Inhalt

- [PostgreSQL als Datenbanksystem](#postgresql-als-datenbanksystem)
- [Installation](#installation)
- [Konfiguration](#konfiguration)
- [Client Secret](#client-secret)
- [Ergänzung des eigenen Server-Projekts](#ergänzung-des-eigenen-server-projekts)
- [Bruno mit einem Access Token](#bruno-mit-einem-access-token)
- [Initial Access Token](#initial-access-token)

## PostgreSQL als Datenbanksystem

Für die Daten von Keycloak wird PostgreSQL als Datenbanksystem verwendet. Dazu
wird eine Datenbank `keycloak`, ein Schema `keycloak` und ein Datenbank-Benutzer
`keycloak` mit Passwort `p` angelegt.

Zunächst wird PostgreSQL als Container im Verzeichnis `extras\compose\postgres`
gestartet:

```shell
    # Windows
    cd extras\compose\keycloak
    # macOS
    cd extras/compose/keycloak

    docker compose up
```

In einer 2-ten Shell wird auf den PostgreSQL-Container mit dem PostgreSQL-Server
zugegriffen:

```shell
    # Windows
    cd extras\compose\keycloak
    # macOS
    cd extras/compose/keycloak

    docker compose exec postgres bash
        psql --dbname=postgres --username=postgres
            CREATE USER keycloak PASSWORD 'p';
            CREATE DATABASE keycloak;
            GRANT ALL ON DATABASE keycloak TO keycloak;
            \q

        psql --dbname=keycloak --username=keycloak
            CREATE SCHEMA IF NOT EXISTS AUTHORIZATION keycloak;
            ALTER ROLE keycloak SET search_path = 'keycloak';
            \q
        exit

    docker compose down
```

## Installation

_Keycloak_ wird als Docker Container gestartet werden, wobei die Daten sowie das
Zertifikat und der private Schlüssel in einem _Named Volume_ abgespeichert
werden. Das selbst-signierte Zertifikat ist in der Datei `extras\compose\keycloak\tls\certificate.crt`
und der private Schlüssel in `extras\compose\keycloak\tls\key.pem` bereitgestellt.
Zunächst wird das Named Volume `kc_data` für die künftigen Daten und das Named
Volume `kc_tls` für das Zertifikat und den privaten Schlüssel angelegt:

```shell
    docker volume create kc_data
    docker volume create kc_tls
```

Für Details zu Volumes siehe https://docs.docker.com/engine/storage/volumes.

Mit dem _Hardened Image_ für _Keycloak_ `dhi.io/keycloak` wird ein Container so
gestartet, dass nur eine _Bash_ mit dem Linux-Superuser mit UID `0` und GID `0`
läuft. Es wird lediglich das Dateisystem vom Keycloak-Image einschließlich der
Named Volumes für Kopiervorgänge in die neu angelegten Named Volumes benötigt
sowie die Berechtigung zum Ändern vom Linux-Owner und von der Linux-Group (s.u.).
`dhi` steht übrigens für _Docker Hardened Image_.

```shell
    # Windows
    cd extras\compose\keycloak
    docker run -v kc_tls:/opt/keycloak/tls -v ./tls:/tmp/tls:ro `
      --rm -it -u 0:0 --entrypoint '' dhi.io/keycloak:26.7.4-debian13 bash

    # macOS/Linux
    cd extras/compose/keycloak
    docker run -v kc_tls:/opt/keycloak/tls -v ./tls:/tmp/tls:ro \
      --rm -it -u 0:0 --entrypoint '' dhi.io/keycloak:26.7.4-debian13 bash

        cp /tmp/tls/certificate.crt /opt/keycloak/tls/kc_cert
        cp /tmp/tls/key.pem /opt/keycloak/tls/kc_key
        chown -R nonroot:nonroot /opt/keycloak/tls
        chmod 400 /opt/keycloak/tls/*
        chmod 500 /opt/keycloak/tls
        exit
```

Um das Zertifikat und den privaten Schlüssel in das Named Volume `kc_tls` kopieren
zu können, wurde das lokale Verzeichnis `.\tls` in `/tmp/tls` bereitgestellt.
In der _bash_ werden deshalb das Zertifikat und der private Schlüssel aus dem
Verzeichnis `/tmp/tls` nach `/opt/keycloak/tls` und deshalb in das Named Volume
`kc_tls` kopiert. Danach wird der Linux-Owner und die -Gruppe jeweils auf `nonroot`
gesetzt.

Jetzt kann der Container für _Keycloak_ zusammen mit dem Container für `PostgreSQL`
gestartet werden:

```shell
    docker compose up
```

Wenn der Container gestartet ist, läuft er intern mit _HTTP_ und Port `8080` sowie
mit _HTTPS_ und Port `8443`. In `compose.yml` sind unterhalb von `environment:`
der temporäre Administrator mit Benutzername und Passwort konfiguriert, und zwar
Benutzername `tmp` und Passwort `p`.

## Konfiguration

Nachdem Keycloak als Container gestartet ist, sind folgende umfangreiche
Konfigurationsschritte _sorgfältig_ durchzuführen, nachdem man in einem
Webbrowser `https://localhost:8843` oder `http://localhost:8880` aufgerufen hat.
Das Mapping von Port `8443` auf `8843` und von `8080` auf `8880` ist in
`compose.yml` eingetragen.

```text
    Einloggen
        Username    tmp
        Password    p
            siehe extras\compose\keycloak\compose.yml

    Menüpunkt "Users"
        Button <Add user> anklicken
            Username    admin
            Email       admin@acme.com
            First name  Keycloak
            Last name   Admin
            <Create> anklicken
        Tab "Credentials" anklicken
            Button <Set password> anklicken
                Password                p
                Password confirmation   p
                Temporary               Off
                Button <Save> anklicken
                Button <Save password> anklicken
        Tab "Role mapping" anklicken
            Im Drop-Down-Menü "Assign role" den Eintrag "Realm roles" auswählen
                Checkbox "admin" anklicken
                Button <Assign> anklicken
        Drop-Down-Menü in der rechten oberen Ecke
            "Sign-Out" anklicken

    Einloggen
        Username    admin
        Password    p

    Menüpunkt "Manage realms" anklicken
        Button <Create realm> anklicken
            Realm name      python
            <Create> anklicken

    Menüpunkt "Clients"
        <Create client> anklicken
        Client ID   python-client
        Name        Python Client
        <Next>
            "Capability config"
                Client authentication       On
                Authorization               Off (ist voreingestellt)
                Authentication Flow         Standard flow                   Haken setzen
                                            Direct access grants            Haken setzen
                                            Service account roles           Haken setzen
        <Next>
            Root URL                https://localhost:8000
            Valid redirect URIs     *
            Web origins             +
        <Save>

        python-client
            Tab "Roles"
                <Create Role> anklicken
                Role name       admin
                <Save> anklicken
            Breadcrumb "Client details" anklicken
            Tab "Roles"
                <Create Role> anklicken
                Role name       gast
                <Save> anklicken

    # https://www.keycloak.org/docs/latest/server_admin/index.html#assigning-permissions-using-roles-and-groups
    Menüpunkt "Users"
        <Add user>
            Required User Actions:      Überprüfen, dass nichts ausgewählt ist
            Username                    admin
            Email                       admin@acme.com
            First name                  Python
            Last name                   Admin
            <Create> anklicken
            Tab "Credentials"
                <Set password> anklicken
                    "p" eingeben und wiederholen
                    "Temporary" auf "Off" setzen
                    <Save> anklicken
                    <Save password> anklicken
            Tab "Role Mapping"
                Drop-Down-Menü "Assign role" anklicken und "Client roles" auswählen
                    "admin"         Haken setzen     (ggf. blättern)
                    "manage-users"  Haken setzen
                    "query-users"   Haken setzen
                    "realm-admin"   Haken setzen
                    "view-users"    Haken setzen
                    <Assign> anklicken
            Tab "Details"
                Required user actions       Überprüfen, dass nichts ausgewählt ist
                <Save> anklicken
        Breadcrumb "Users" anklicken
            WICHTIG: "admin" ist mit der Emailadresse aufgelistet

    Menüpunkt "Realm settings"
        Tab "Sessions"
            # Refresh Token: siehe https://stackoverflow.com/questions/52040265/how-to-specify-refresh-tokens-lifespan-in-keycloak
            SSO Session Idle                                1 Hours
            <Save> anklicken
        Tab "Tokens"
            Access Tokens
                Access Token Lifespan                       30 Minutes
                Access Token Lifespan For Implicit Flow     30 Minutes
                <Save> anklicken
```

Mit der URL `https://localhost:8843/realms/python/.well-known/openid-configuration`
kann man in einem Webbrowser die Konfiguration als JSON-Datensatz erhalten.

Die Bestandteile der Basis-URL `https://localhost:8443/realms/python` sind in der
Konfigurationsdatei `src\config\config.toml` in der _Table_ `[keycloak]`
eingetragen:

- `schema`: Defaultwert ist `https`
- `host`: Defaultwert ist `keycloak`
- `port`: Defaultwert ist `8443`

Die Defaultwerte sind in `src\gast\config\keycloak.py` definiert.

## Client Secret

Das _Client Secret_ des Clients `python-client` steht nicht im Repository, sondern in
der Datei `.env`, die nicht eingecheckt wird:

- `.env` im Projektverzeichnis (Server auf dem eigenen Rechner),
- `extras\compose\gast\.env` (Server im Docker Container),
- `extras\bruno\gast\.env` (Bruno).

Jeweils als Zeile `CLIENT_SECRET=...`. Man findet den Wert in _Keycloak_:

- Menuepunkt `Clients`
- `python-client` aus der Liste beim voreingestellten Tab `Clients list` auswaehlen
- Tab `Credentials` anklicken
- Die Zeichenkette beim Label `Client Secret` ablesen.

Im Projekt `hotel` steht derselbe Wert bei `client-secret` in `app.toml`.

## Ergänzung des eigenen Server-Projekts

In `src\security` liegen `keycloak-service.mts` und `auth-router.mts`. Mit einem
QUERY-Request auf `/auth/token` und den Properties `username` und `password` liefert
der eigene Server die Tokens von Keycloak. `GET /auth/me` prueft den Token aus dem
Header `Authorization` und liefert Benutzername und Rollen.

## Bruno mit einem Access Token

Siehe `ReadMe.md` in `extras\bruno\gast`.

## Initial Access Token

Ein _Initial Access Token_ für z.B. einen API-Client wurde bei der obigen Konfiguration
für _Keycloak_ folgendermaßen erzeugt:

- Menüpunkt `Clients`
- Tab `Initial access token` anklicken
- Button `Create` anklicken und eine hinreichend lange Gültigkeitsdauer einstellen.
