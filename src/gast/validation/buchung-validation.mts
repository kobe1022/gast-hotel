import { verpflegungEnum, zahlungsartEnum, zimmerkategorieEnum } from '../../db/schema.mts';
import { z } from 'zod';

export const MAX_ANZAHL_GAESTE = 10;

export const BuchungSchema = z
    .strictObject({
        betrag: z.number().gte(0),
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
