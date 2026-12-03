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
    treuestufe INTEGER NOT NULL
        CONSTRAINT gast_treuestufe_check CHECK (treuestufe BETWEEN 0 AND 9),
    has_newsletter BOOLEAN NOT NULL DEFAULT FALSE,
    geburtsdatum DATE
        CONSTRAINT gast_geburtsdatum_check CHECK (geburtsdatum < current_date),
    homepage TEXT,
    username TEXT NOT NULL,
    erzeugt TIMESTAMP NOT NULL DEFAULT now(),
    aktualisiert TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE gast.adresse (
    id INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 1000) PRIMARY KEY,
    plz TEXT NOT NULL
        CONSTRAINT adresse_plz_check CHECK (plz ~ '^[0-9]{5}$'),
    ort TEXT NOT NULL,
    gast_id INTEGER NOT NULL UNIQUE REFERENCES gast.gast(id) ON DELETE CASCADE
);

CREATE TABLE gast.buchung (
    id INTEGER GENERATED ALWAYS AS IDENTITY (START WITH 1000) PRIMARY KEY,
    betrag NUMERIC(10, 2) NOT NULL,
    waehrung TEXT NOT NULL
        CONSTRAINT buchung_waehrung_check CHECK (waehrung ~ '^[A-Z]{3}$'),
    zimmerkategorie gast.zimmerkategorie NOT NULL,
    verpflegung gast.verpflegung NOT NULL,
    zahlungsart gast.zahlungsart NOT NULL,
    anreise DATE NOT NULL,
    abreise DATE NOT NULL
        CONSTRAINT buchung_abreise_check CHECK (abreise > anreise),
    anzahl_gaeste INTEGER NOT NULL
        CONSTRAINT buchung_anzahl_gaeste_check CHECK (anzahl_gaeste BETWEEN 1 AND 10),
    gast_id INTEGER NOT NULL REFERENCES gast.gast(id) ON DELETE CASCADE
);

CREATE INDEX gast_nachname_idx ON gast.gast (nachname);
-- gast_id in "adresse" hat durch UNIQUE bereits einen Index
CREATE INDEX adresse_plz_idx ON gast.adresse (plz);
CREATE INDEX buchung_gast_id_idx ON gast.buchung (gast_id);
