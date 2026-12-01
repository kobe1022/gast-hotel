-- reines SQL-Aequivalent zu src/db/schema.mts (Referenz/Doku + Populate),
-- entspricht der von drizzle-kit generierten Migration unter drizzle/

CREATE SCHEMA gast;

CREATE TYPE gast.zimmerkategorie AS ENUM (
    'EINZELZIMMER', 'DOPPELZIMMER', 'FAMILIENZIMMER',
    'JUNIOR_SUITE', 'SUITE', 'PRESIDENTIAL_SUITE'
);
CREATE TYPE gast.verpflegung AS ENUM (
    'UEBERNACHTUNG', 'FRUEHSTUECK', 'HALBPENSION', 'VOLLPENSION', 'ALL_INCLUSIVE'
);
CREATE TYPE gast.zahlungsart AS ENUM ('KREDITKARTE', 'BAR', 'UEBERWEISUNG', 'PAYPAL');

CREATE TABLE gast.gast (
    id INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 1000) PRIMARY KEY,
    version INTEGER NOT NULL DEFAULT 0,
    vorname TEXT NOT NULL,
    nachname TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    treuestufe INTEGER NOT NULL,
    has_newsletter BOOLEAN NOT NULL,
    geburtsdatum DATE,
    homepage TEXT,
    username TEXT NOT NULL,
    erzeugt TIMESTAMP NOT NULL DEFAULT now(),
    aktualisiert TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE gast.adresse (
    id INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 1000) PRIMARY KEY,
    plz TEXT NOT NULL,
    ort TEXT NOT NULL,
    gast_id INTEGER NOT NULL UNIQUE REFERENCES gast.gast(id) ON DELETE CASCADE
);

CREATE TABLE gast.buchung (
    id INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 1000) PRIMARY KEY,
    betrag NUMERIC(10, 2) NOT NULL,
    waehrung TEXT NOT NULL,
    zimmerkategorie gast.zimmerkategorie NOT NULL,
    verpflegung gast.verpflegung NOT NULL,
    zahlungsart gast.zahlungsart NOT NULL,
    anreise DATE NOT NULL,
    abreise DATE NOT NULL,
    anzahl_gaeste INTEGER NOT NULL,
    gast_id INTEGER NOT NULL REFERENCES gast.gast(id) ON DELETE CASCADE
);

CREATE INDEX buchung_gast_id_idx ON gast.buchung (gast_id);
