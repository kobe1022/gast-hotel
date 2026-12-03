import { verpflegungEnum, zahlungsartEnum, zimmerkategorieEnum } from '../../db/schema.mts';
import { z } from 'zod';

export const MAX_ANZAHL_GAESTE = 10;
// wie die Spalte NUMERIC(10,2): 8 Stellen vor und 2 Stellen nach dem Komma
const BETRAG_GRENZE = 100_000_000;
const CENT = 0.01;

export const BuchungSchema = z
    .strictObject({
        betrag: z.number().gte(0).lt(BETRAG_GRENZE).multipleOf(CENT),
        waehrung: z.string().regex(/^[A-Z]{3}$/u, { message: 'Ungültiger Währungscode' }),
        // die Werte der Enums stehen nur im DB-Schema
        zimmerkategorie: z.enum(zimmerkategorieEnum.enumValues),
        verpflegung: z.enum(verpflegungEnum.enumValues),
        zahlungsart: z.enum(zahlungsartEnum.enumValues),
        anreise: z.iso.date(),
        abreise: z.iso.date(),
        anzahlGaeste: z.int().gte(1).lte(MAX_ANZAHL_GAESTE),
    })
    // ISO-Datumswerte lassen sich als Strings vergleichen
    .refine(({ anreise, abreise }) => abreise > anreise, {
        message: 'Die Abreise muss nach der Anreise liegen',
        path: ['abreise'],
    });

export type BuchungType = z.infer<typeof BuchungSchema>;
