import { beforeEach, describe, expect, test, vi } from 'vitest';
import { EmailExistsError } from './errors.mts';
import { type GastNeuType } from '../validation/gast-validation.mts';
import { insert } from './gast-write-service.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const {
    selectMock,
    fromMock,
    whereMock,
    limitMock,
    insertMock,
    valuesMock,
    returningMock,
    transactionMock,
} = vi.hoisted(() => {
    return {
        selectMock: vi.fn<(...args: unknown[]) => unknown>(),
        fromMock: vi.fn<(...args: unknown[]) => unknown>(),
        whereMock: vi.fn<(...args: unknown[]) => unknown>(),
        limitMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),

        insertMock: vi.fn<(...args: unknown[]) => unknown>(),
        valuesMock: vi.fn<(...args: unknown[]) => unknown>(),
        returningMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),

        transactionMock:
            vi.fn<
                (
                    callback: (tx: { insert: (...args: unknown[]) => unknown }) => Promise<unknown>,
                ) => Promise<unknown>
            >(),
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../../config/db.mts'), () => {
    return {
        db: {
            select: selectMock,
            transaction: transactionMock,
        } as unknown as typeof import('../../config/db.mts').db,
    };
});

// Hoisting: wird an den (Datei-) Anfang verschoben
const { sendmailMock, mockedSendmail } = vi.hoisted(() => {
    const sendmail = vi.fn<(...args: unknown[]) => Promise<undefined>>();
    return { sendmailMock: sendmail, mockedSendmail: { sendmail } };
});

// vi.mock() bewirkt Hoisting
vi.mock(
    import('../../mail/sendmail.mts'),
    () => mockedSendmail as unknown as typeof import('../../mail/sendmail.mts'),
);

const ID_NEU = 1234;

const gastNeu: GastNeuType = {
    vorname: 'Anna',
    nachname: 'Neumann',
    email: 'anna.neumann@acme.com',
    treuestufe: 2,
    hasNewsletter: true,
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

const ANZAHL_INSERTS = 3;
const ANZAHL_INSERTS_OHNE_BUCHUNGEN = 2;
const ZWEITER_AUFRUF = 2;
const DRITTER_AUFRUF = 3;

// oxlint-disable-next-line max-lines-per-function
describe('gast-write-service: insert', () => {
    beforeEach(() => {
        vi.resetAllMocks();

        // Pruefung der E-Mail-Adresse: select -> from -> where -> limit
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ where: whereMock });
        whereMock.mockReturnValue({ limit: limitMock });

        // Transaktion mit insert -> values -> returning
        transactionMock.mockImplementation(async (work) => await work({ insert: insertMock }));
        insertMock.mockReturnValue({ values: valuesMock });
        valuesMock.mockReturnValue({ returning: returningMock });
    });

    test('neuer Gast', async () => {
        // given
        const id = 1234;
        limitMock.mockResolvedValueOnce([]);
        returningMock.mockResolvedValueOnce([{ id }]);

        // when
        const idNeu = await insert(gastNeu);

        // then
        expect(idNeu).toBe(id);
        // Gast, Adresse und Buchungen
        expect(insertMock).toHaveBeenCalledTimes(ANZAHL_INSERTS);
        expect(valuesMock).toHaveBeenNthCalledWith(ZWEITER_AUFRUF, {
            ...gastNeu.adresse,
            gastId: id,
        });
        expect(valuesMock).toHaveBeenNthCalledWith(DRITTER_AUFRUF, [
            { ...gastNeu.buchungen?.[0], betrag: '199.9', gastId: id },
        ]);
    });

    test('neuer Gast ohne Buchungen', async () => {
        // given
        const { buchungen, ...ohneBuchungen } = gastNeu;
        limitMock.mockResolvedValueOnce([]);
        returningMock.mockResolvedValueOnce([{ id: 1 }]);

        // when
        await insert(ohneBuchungen);

        // then
        expect(buchungen).toBeDefined();
        // nur Gast und Adresse
        expect(insertMock).toHaveBeenCalledTimes(ANZAHL_INSERTS_OHNE_BUCHUNGEN);
    });

    test('Willkommensmail an den neuen Gast', async () => {
        // given
        limitMock.mockResolvedValueOnce([]);
        returningMock.mockResolvedValueOnce([{ id: ID_NEU }]);

        // when
        await insert({ ...gastNeu, nachname: '<b>Neumann</b>' });

        // then: Eingaben werden nicht als HTML interpretiert
        const [params] = sendmailMock.mock.calls[0] as [
            { subject: string; body: string; to: string },
        ];

        expect(sendmailMock).toHaveBeenCalledOnce();
        expect(params.to).toBe(gastNeu.email);
        expect(params.subject).toContain(String(ID_NEU));
        expect(params.body).toContain('&lt;b&gt;Neumann&lt;/b&gt;');
        expect(params.body).not.toContain('<b>');
    });

    test('E-Mail-Adresse existiert bereits', async () => {
        // given
        limitMock.mockResolvedValueOnce([{ id: 1000 }]);

        // when / then
        await expect(insert(gastNeu)).rejects.toThrow(EmailExistsError);
        expect(transactionMock).not.toHaveBeenCalled();
        expect(sendmailMock).not.toHaveBeenCalled();
    });
});
