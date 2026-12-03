-- Laeuft einmalig als Superuser "postgres" in der Datenbank "gast"

-- Passwort aus der Umgebung, es gilt nur fuer diesen Lauf
\set gast_password `printf '%s' "$GAST_PASSWORD"`

CREATE USER gast PASSWORD :'gast_password';

-- CREATE: der App-Benutzer darf das Schema "gast" loeschen und neu anlegen
GRANT CONNECT, CREATE ON DATABASE gast TO gast;
ALTER ROLE gast SET search_path = 'gast';

-- Verbindungen ueber das Netzwerk nur noch mit TLS
\! sed -i -E 's/^host([[:space:]])/hostssl\1/' "$PGDATA/pg_hba.conf"
