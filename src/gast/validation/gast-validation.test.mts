import { GastNeuSchema, GastUpdateSchema } from './gast-validation.mts';
import { describe, expect, test } from 'vitest';
import { ZodError } from 'zod';

const gastNeu = {
    vorname: 'Anna',
    nachname: 'Neumann',
    email: 'anna.neumann@acme.com',
    treuestufe: 2,
    hasNewsletter: true,
    geburtsdatum: '1992-03-15',
    homepage: 'https://acme.com',
    username: 'aneumann',
    adresse: { plz: '76133', ort: 'Karlsruhe' },
    buchungen: [
        {
            betrag: 199.9,
            waehrung: 'EUR',
            zimmerkategorie: 'DOPPELZIMMER',
            verpflegung: 'FRUEHSTUECK',
            zahlungsart: 'KREDITKARTE',
            anreise: '2026-03-01',
            abreise: '2026-03-04',
            anzahlGaeste: 2,
        },
    ],
};

// Pfade der Fehler, z.B. ['adresse.plz', 'email']
const pfade = (daten: unknown) => {
    const result = GastNeuSchema.safeParse(daten);
    expect(result.success).toBe(false);
    return (result.error as ZodError).issues.map((issue) => issue.path.join('.')).toSorted();
};

// oxlint-disable-next-line max-lines-per-function
describe('gast-validation', () => {
    test('GastNeuSchema: gueltige Daten', () => {
        // when
        const gast = GastNeuSchema.parse(gastNeu);

        // then
        expect(gast.nachname).toBe('Neumann');
        expect(gast.buchungen).toHaveLength(1);
    });

    test('GastNeuSchema: nur Pflichtfelder', () => {
        // given
        const { geburtsdatum, homepage, buchungen, ...pflicht } = gastNeu;

        // when / then
        expect(geburtsdatum).toBeDefined();
        expect(homepage).toBeDefined();
        expect(buchungen).toBeDefined();
        expect(GastNeuSchema.safeParse(pflicht).success).toBe(true);
    });

    test('GastNeuSchema: ungueltige Daten liefern eine Liste der Fehler', () => {
        // given
        const ungueltig = {
            ...gastNeu,
            vorname: '',
            email: 'keine-email',
            treuestufe: 9,
            homepage: 'anyHomepage',
            adresse: { plz: '1', ort: '' },
            buchungen: [{ ...gastNeu.buchungen[0], betrag: -1, abreise: '2026-02-01' }],
        };

        // when / then
        expect(pfade(ungueltig)).toStrictEqual([
            'adresse.ort',
            'adresse.plz',
            'buchungen.0.abreise',
            'buchungen.0.betrag',
            'email',
            'homepage',
            'treuestufe',
            'vorname',
        ]);
    });

    test('GastNeuSchema: fehlende Pflichtfelder und unbekannte Properties', () => {
        // when / then
        expect(pfade({ vorname: 'Anna', gibtsnicht: true })).toStrictEqual([
            '',
            'adresse',
            'email',
            'hasNewsletter',
            'nachname',
            'treuestufe',
            'username',
        ]);
    });

    test('GastUpdateSchema: ohne Adresse und Buchungen', () => {
        // given
        const { adresse, buchungen, ...update } = gastNeu;

        // when / then
        expect(adresse).toBeDefined();
        expect(buchungen).toBeDefined();
        expect(GastUpdateSchema.safeParse(update).success).toBe(true);
        expect(GastUpdateSchema.safeParse(gastNeu).success).toBe(false);
    });
});
