import {
    pgSchema,
    pgTable,
    integer,
    text,
    numeric,
    pgEnum,
    date,
    boolean,
    timestamp,
    index,
    foreignKey,
    primaryKey,
    unique,
    check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const gast = pgSchema('gast');
export const verpflegungInGast = gast.enum('verpflegung', [
    'UEBERNACHTUNG',
    'FRUEHSTUECK',
    'HALBPENSION',
    'VOLLPENSION',
    'ALL_INCLUSIVE',
]);
export const zahlungsartInGast = gast.enum('zahlungsart', [
    'KREDITKARTE',
    'BAR',
    'UEBERWEISUNG',
    'PAYPAL',
]);
export const zimmerkategorieInGast = gast.enum('zimmerkategorie', [
    'EINZELZIMMER',
    'DOPPELZIMMER',
    'FAMILIENZIMMER',
    'JUNIOR_SUITE',
    'SUITE',
    'PRESIDENTIAL_SUITE',
]);

export const adresseInGast = gast.table(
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
            foreignColumns: [gastInGast.id],
            name: 'adresse_gast_id_fkey',
        }).onDelete('cascade'),
        index('adresse_plz_idx').using('btree', table.plz.asc().nullsLast()),
        unique('adresse_gast_id_key').on(table.gastId),
        check('adresse_plz_check', sql`(plz ~ '^[0-9]{5}$'::text)`),
    ],
);

export const buchungInGast = gast.table(
    'buchung',
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity({ startWith: 1000 }),
        betrag: numeric({ precision: 10, scale: 2 }).notNull(),
        waehrung: text().notNull(),
        zimmerkategorie: zimmerkategorieInGast().notNull(),
        verpflegung: verpflegungInGast().notNull(),
        zahlungsart: zahlungsartInGast().notNull(),
        anreise: date().notNull(),
        abreise: date().notNull(),
        anzahlGaeste: integer('anzahl_gaeste').notNull(),
        gastId: integer('gast_id').notNull(),
    },
    (table) => [
        foreignKey({
            columns: [table.gastId],
            foreignColumns: [gastInGast.id],
            name: 'buchung_gast_id_fkey',
        }).onDelete('cascade'),
        index('buchung_gast_id_idx').using('btree', table.gastId.asc().nullsLast()),
        check('buchung_abreise_check', sql`(abreise > anreise)`),
        check('buchung_anzahl_gaeste_check', sql`((anzahl_gaeste >= 1) AND (anzahl_gaeste <= 10))`),
        check('buchung_waehrung_check', sql`(waehrung ~ '^[A-Z]{3}$'::text)`),
    ],
);

export const gastInGast = gast.table(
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
        erzeugt: timestamp()
            .default(sql`now()`)
            .notNull(),
        aktualisiert: timestamp()
            .default(sql`now()`)
            .notNull(),
    },
    (table) => [
        index('gast_nachname_idx').using('btree', table.nachname.asc().nullsLast()),
        unique('gast_email_key').on(table.email),
        check('gast_geburtsdatum_check', sql`(geburtsdatum < CURRENT_DATE)`),
        check('gast_treuestufe_check', sql`((treuestufe >= 0) AND (treuestufe <= 9))`),
    ],
);
