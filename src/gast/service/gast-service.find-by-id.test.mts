import { GastDTO, type GastSelect } from './gast-dto.mts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { type AdresseSelect } from './adresse-dto.mts';
import { type BuchungSelect } from './buchung-dto.mts';
import { NotFoundError } from './errors.mts';
import { findById } from './gast-service.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { selectMock, fromMock, leftJoinMock, whereMock, limitMock } = vi.hoisted(() => {
    return {
        selectMock: vi.fn<(...args: unknown[]) => unknown>(),
        fromMock: vi.fn<(...args: unknown[]) => unknown>(),
        leftJoinMock: vi.fn<(...args: unknown[]) => unknown>(),
        whereMock: vi.fn<(...args: unknown[]) => unknown>(),
        limitMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/db.mts'), () => {
    return {
        db: {
            select: selectMock,
        } as unknown as typeof import('../../config/db.mts').db,
    };
});

const id = 1000;
const gastSelectMock: Readonly<GastSelect> = {
    id,
    version: 0,
    vorname: 'Alexander',
    nachname: 'Nagel',
    email: 'alexander.nagel@acme.com',
    treuestufe: 3,
    hasNewsletter: true,
    geburtsdatum: '1990-01-02',
    homepage: 'https://acme.com',
    username: 'anagel',
    erzeugt: new Date('2026-01-01T10:00:00'),
    aktualisiert: new Date('2026-01-01T10:00:00'),
};
const adresseSelectMock: Readonly<AdresseSelect> = {
    id: 1000,
    plz: '76133',
    ort: 'Karlsruhe',
    gastId: id,
};
const buchungSelectMock: Readonly<BuchungSelect> = {
    id: 1000,
    betrag: '199.90',
    waehrung: 'EUR',
    zimmerkategorie: 'DOPPELZIMMER',
    verpflegung: 'FRUEHSTUECK',
    zahlungsart: 'KREDITKARTE',
    anreise: '2026-03-01',
    abreise: '2026-03-04',
    anzahlGaeste: 2,
    gastId: id,
};

describe('gast-service: findById', () => {
    beforeEach(() => {
        vi.resetAllMocks();

        // Mocking der Drizzle-Abfragen: 1. Gast mit Adresse (Left Join), 2. Buchungen
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValueOnce({ leftJoin: leftJoinMock }).mockReturnValueOnce({
            where: whereMock,
        });
        leftJoinMock.mockReturnValue({ where: whereMock });
    });

    test('id vorhanden', async () => {
        // given
        whereMock
            .mockReturnValueOnce({ limit: limitMock })
            .mockResolvedValueOnce([buchungSelectMock]);
        limitMock.mockResolvedValueOnce([{ gast: gastSelectMock, adresse: adresseSelectMock }]);

        // when
        const gast = await findById(id);

        // then
        expect(gast).toStrictEqual(
            new GastDTO(gastSelectMock, adresseSelectMock, [buchungSelectMock]),
        );
        expect(gast.adresse?.ort).toBe('Karlsruhe');
        expect(gast.buchungen).toHaveLength(1);
    });

    test('id vorhanden, aber ohne Adresse und Buchungen', async () => {
        // given
        whereMock.mockReturnValueOnce({ limit: limitMock }).mockResolvedValueOnce([]);
        limitMock.mockResolvedValueOnce([{ gast: gastSelectMock, adresse: null }]);

        // when
        const gast = await findById(id);

        // then
        expect(gast.adresse).toBeUndefined();
        expect(gast.buchungen).toStrictEqual([]);
    });

    test('id nicht vorhanden', async () => {
        // given
        const idNichtVorhanden = 999_999;
        whereMock.mockReturnValueOnce({ limit: limitMock });
        limitMock.mockResolvedValueOnce([]);

        // when / then
        await expect(findById(idNichtVorhanden)).rejects.toThrow(NotFoundError);
    });
});
