// oxlint-disable no-magic-numbers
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
        const { homepage, ...pflicht } = gastNeu;

        // when / then
        expect(homepage).toBeDefined();
        expect(GastNeuSchema.safeParse({ ...pflicht, buchungen: [] }).success).toBe(true);
    });

    test.each([
        ['nachname', 'neumann'],
        ['nachname', 'Neumann2'],
        ['vorname', 'A'.repeat(65)],
        ['treuestufe', 0],
        ['treuestufe', 10],
        ['geburtsdatum', '2999-01-01'],
        ['username', 'ab'],
        ['username', 'a'.repeat(21)],
    ])('GastNeuSchema: ungueltiger Wert fuer %s: %s', (property, wert) => {
        // when / then
        expect(pfade({ ...gastNeu, [property]: wert })).toStrictEqual([property]);
    });

    test.each([
        ['nachname', 'Müller-Lüdenscheidt'],
        ['treuestufe', 9],
    ])('GastNeuSchema: gueltiger Wert fuer %s: %s', (property, wert) => {
        // when / then
        expect(GastNeuSchema.safeParse({ ...gastNeu, [property]: wert }).success).toBe(true);
    });

    test.each([-1, 1.234, 100_000_000])('GastNeuSchema: ungueltiger Betrag %d', (betrag) => {
        // given
        const buchungen = [{ ...gastNeu.buchungen[0], betrag }];

        // when / then
        expect(pfade({ ...gastNeu, buchungen })).toStrictEqual(['buchungen.0.betrag']);
    });

    test.each([0.1, 450.55, 99_999_999.99])('GastNeuSchema: gueltiger Betrag %d', (betrag) => {
        // given
        const buchungen = [{ ...gastNeu.buchungen[0], betrag }];

        // when / then
        expect(GastNeuSchema.safeParse({ ...gastNeu, buchungen }).success).toBe(true);
    });

    test('GastNeuSchema: ungueltige Daten liefern eine Liste der Fehler', () => {
        // given
        const ungueltig = {
            ...gastNeu,
            vorname: '',
            email: 'keine-email',
            treuestufe: 10,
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
            'buchungen',
            'email',
            'geburtsdatum',
            'hasNewsletter',
            'nachname',
            'treuestufe',
            'username',
        ]);
    });

    test('GastUpdateSchema: ohne Adresse, Buchungen und Benutzername', () => {
        // given
        const { adresse, buchungen, username, ...update } = gastNeu;

        // when / then
        expect(adresse).toBeDefined();
        expect(buchungen).toBeDefined();
        expect(GastUpdateSchema.safeParse({ ...update, username }).success).toBe(false);
        expect(GastUpdateSchema.safeParse(update).success).toBe(true);
        expect(GastUpdateSchema.safeParse(gastNeu).success).toBe(false);
    });
});
