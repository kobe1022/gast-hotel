-- Schema und Tabellen als Benutzer "gast" anlegen, damit sie ihm gehoeren
SET ROLE gast;
\i /sql/create-table.sql
RESET ROLE;

-- COPY aus Dateien ist dem Superuser vorbehalten
\i /sql/copy-csv.sql
