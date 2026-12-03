// Alternativen zu Zod:
//      ajv -> JSON schema statt TypeScript-Code
//      valibot
//      arktype
//      joi von Hapi
//      class-validator (urspruengl. in Nest integriert)

import { AdresseSchema } from './adresse-validation.mts';
import { BuchungSchema } from './buchung-validation.mts';
import { z } from 'zod';

export const MAX_TREUESTUFE = 9;
const MAX_LAENGE = 64;
const MIN_USERNAME = 3;
const MAX_USERNAME = 20;
const NACHNAME_PATTERN = /^[A-ZÄÖÜ][a-zäöüß]+(?:-[A-ZÄÖÜ][a-zäöüß]+)?$/u;
const LAENGE_DATUM = 10;

// ISO-Datumswerte lassen sich als Strings vergleichen
const inDerVergangenheit = (datum: string) =>
    datum < new Date().toISOString().slice(0, LAENGE_DATUM);

const GastSchema = z.strictObject({
    // bei GraphQL ist der Typ ID i.a. ein String
    id: z.union([z.number().int().gt(0), z.string().regex(/^[1-9]\d*$/u)]),
    version: z.int().gte(0),
    vorname: z.string().min(1, { message: 'Der Vorname fehlt' }).max(MAX_LAENGE),
    nachname: z
        .string()
        .regex(NACHNAME_PATTERN, { message: 'Ungültiger Nachname' })
        .max(MAX_LAENGE),
    email: z.email(),
    treuestufe: z.int().gte(1).lte(MAX_TREUESTUFE),
    hasNewsletter: z.boolean(),
    geburtsdatum: z.iso.date().refine(inDerVergangenheit, {
        message: 'Das Geburtsdatum muss in der Vergangenheit liegen',
    }),
    homepage: z.httpUrl().optional(),
    username: z.string().min(MIN_USERNAME).max(MAX_USERNAME),

    adresse: AdresseSchema,
    buchungen: z.array(BuchungSchema),
});

// https://zod.dev/compile seit Zod 4.5
export const GastNeuSchema = z
    .compile(
        GastSchema.omit({
            id: true,
            version: true,
        }),
    )
    .readonly();

export const GastUpdateSchema = z
    .compile(
        GastSchema.omit({
            id: true,
            version: true,
            adresse: true,
            buchungen: true,
            // der Benutzername wird nur beim Neuanlegen vergeben
            username: true,
        }),
    )
    .readonly();

export type GastNeuType = z.infer<typeof GastNeuSchema>;
export type GastUpdateType = z.infer<typeof GastUpdateSchema>;
