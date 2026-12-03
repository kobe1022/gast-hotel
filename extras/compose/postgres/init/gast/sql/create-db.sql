-- Laeuft einmalig als Superuser "postgres" in der Datenbank "gast"

-- Passwort aus dem Docker Secret lesen, steht nicht im Repository
\set gast_password `tr -d '\r\n' < /run/secrets/gast_password`

CREATE USER gast PASSWORD :'gast_password';

-- CREATE: der App-Benutzer darf das Schema "gast" loeschen und neu anlegen
GRANT CONNECT, CREATE ON DATABASE gast TO gast;
ALTER ROLE gast SET search_path = 'gast';

-- Verbindungen ueber das Netzwerk nur noch mit TLS
\! sed -i -E 's/^host([[:space:]])/hostssl\1/' "$PGDATA/pg_hba.conf"
