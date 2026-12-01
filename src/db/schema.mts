import {
    boolean,
    date,
    foreignKey,
    index,
    integer,
    numeric,
    pgSchema,
    text,
    timestamp,
    unique,
} from 'drizzle-orm/pg-core';

// siehe extras/doc/ER-Diagramm.plantuml
export const gastSchema = pgSchema('gast');

export const zimmerkategorieEnum = gastSchema.enum('zimmerkategorie', [
    'EINZELZIMMER',
    'DOPPELZIMMER',
    'FAMILIENZIMMER',
    'JUNIOR_SUITE',
    'SUITE',
    'PRESIDENTIAL_SUITE',
]);

export const verpflegungEnum = gastSchema.enum('verpflegung', [
    'UEBERNACHTUNG',
    'FRUEHSTUECK',
    'HALBPENSION',
    'VOLLPENSION',
    'ALL_INCLUSIVE',
]);

export const zahlungsartEnum = gastSchema.enum('zahlungsart', [
    'KREDITKARTE',
    'BAR',
    'UEBERWEISUNG',
    'PAYPAL',
]);

export const gastTable = gastSchema.table(
    'gast',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
        version: integer().default(0).notNull(),
        vorname: text().notNull(),
        nachname: text().notNull(),
        email: text().notNull(),
        treuestufe: integer().notNull(),
        hasNewsletter: boolean('has_newsletter').notNull(),
        geburtsdatum: date(),
        homepage: text(),
        username: text().notNull(),
        erzeugt: timestamp().defaultNow().notNull(),
        aktualisiert: timestamp().defaultNow().notNull(),
    },
    (table) => [unique('gast_email_key').on(table.email)],
);

// 1:1 zu Gast
export const adresseTable = gastSchema.table(
    'adresse',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
        plz: text().notNull(),
        ort: text().notNull(),
        gastId: integer('gast_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.gastId],
            foreignColumns: [gastTable.id],
            name: 'adresse_gast_id_fkey',
        }).onDelete('cascade'),
        unique('adresse_gast_id_key').on(table.gastId), // macht es zu 1:1 (+ impliziter Index)
    ],
);

// 1:n zu Gast
export const buchungTable = gastSchema.table(
    'buchung',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
        betrag: numeric({ precision: 10, scale: 2 }).notNull(),
        waehrung: text().notNull(),
        zimmerkategorie: zimmerkategorieEnum().notNull(),
        verpflegung: verpflegungEnum().notNull(),
        zahlungsart: zahlungsartEnum().notNull(),
        anreise: date().notNull(),
        abreise: date().notNull(),
        anzahlGaeste: integer('anzahl_gaeste').notNull(),
        gastId: integer('gast_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.gastId],
            foreignColumns: [gastTable.id],
            name: 'buchung_gast_id_fkey',
        }).onDelete('cascade'),
        index('buchung_gast_id_idx').using('btree', table.gastId.asc().nullsLast()),
    ],
);
