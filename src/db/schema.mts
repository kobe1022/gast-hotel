import {
    boolean,
    check,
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
import { sql } from 'drizzle-orm';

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
        hasNewsletter: boolean('has_newsletter').default(false).notNull(),
        geburtsdatum: date(),
        homepage: text(),
        username: text().notNull(),
        erzeugt: timestamp().defaultNow().notNull(),
        aktualisiert: timestamp().defaultNow().notNull(),
    },
    (table) => [
        unique('gast_email_key').on(table.email),
        index('gast_nachname_idx').using('btree', table.nachname.asc().nullsLast()),
        check('gast_treuestufe_check', sql`${table.treuestufe} BETWEEN 0 AND 9`),
        check('gast_geburtsdatum_check', sql`${table.geburtsdatum} < current_date`),
    ],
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
        index('adresse_plz_idx').using('btree', table.plz.asc().nullsLast()),
        check('adresse_plz_check', sql`${table.plz} ~ '^[0-9]{5}$'`),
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
        check('buchung_waehrung_check', sql`${table.waehrung} ~ '^[A-Z]{3}$'`),
        check('buchung_abreise_check', sql`${table.abreise} > ${table.anreise}`),
        check('buchung_anzahl_gaeste_check', sql`${table.anzahlGaeste} BETWEEN 1 AND 10`),
    ],
);
