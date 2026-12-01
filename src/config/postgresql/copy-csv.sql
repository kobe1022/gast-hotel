-- Pfade beziehen sich auf das Dateisystem des DB-Servers (Postgres-Container),
-- siehe Mount von extras/compose/postgres/init/gast/csv nach /csv in compose.yml

COPY gast.gast (id, version, vorname, nachname, email, treuestufe, has_newsletter, geburtsdatum, homepage, username, erzeugt, aktualisiert)
    FROM '/csv/gast.csv' (FORMAT csv, HEADER true);
COPY gast.adresse (id, plz, ort, gast_id)
    FROM '/csv/adresse.csv' (FORMAT csv, HEADER true);
COPY gast.buchung (id, betrag, waehrung, zimmerkategorie, verpflegung, zahlungsart, anreise, abreise, anzahl_gaeste, gast_id)
    FROM '/csv/buchung.csv' (FORMAT csv, HEADER true);

-- GENERATED ALWAYS: COPY erlaubt explizite ids, die Identity-Sequenz bleibt aber
-- stehen. Ohne Reset kollidieren spaetere INSERTs mit den Werten aus den CSVs.
SELECT setval(pg_get_serial_sequence('gast.gast', 'id'), (SELECT max(id) FROM gast.gast));
SELECT setval(pg_get_serial_sequence('gast.adresse', 'id'), (SELECT max(id) FROM gast.adresse));
SELECT setval(pg_get_serial_sequence('gast.buchung', 'id'), (SELECT max(id) FROM gast.buchung));
