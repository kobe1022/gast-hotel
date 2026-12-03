import { GastDTO, type GastSelect } from './gast-dto.mts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { find, findAll } from './gast-service.mts';
import { type AdresseSelect } from './adresse-dto.mts';
import { NotFoundError } from './errors.mts';
import { type Pageable } from './pageable.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { selectMock, fromMock, leftJoinMock, whereMock, orderByMock, offsetMock, limitMock } =
    vi.hoisted(() => {
        return {
            selectMock: vi.fn<(...args: unknown[]) => unknown>(),
            fromMock: vi.fn<(...args: unknown[]) => unknown>(),
            leftJoinMock: vi.fn<(...args: unknown[]) => unknown>(),
            whereMock: vi.fn<(...args: unknown[]) => unknown>(),
            orderByMock: vi.fn<(...args: unknown[]) => unknown>(),
            offsetMock: vi.fn<(...args: unknown[]) => unknown>(),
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

const gastSelectMock: Readonly<GastSelect> = {
    id: 1000,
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
    gastId: 1000,
};
const gastMockDTO = new GastDTO(gastSelectMock, adresseSelectMock);
const pageable: Pageable = { number: 0, size: 5 };

// Abfrage der Seite: select -> from -> leftJoin -> [where ->] orderBy -> offset -> limit
// anschliessend die Abfrage der Gesamtzahl
const mockDrizzleQuery = (mitWhere: boolean) => {
    selectMock.mockReturnValue({ from: fromMock });
    fromMock.mockReturnValueOnce({ leftJoin: leftJoinMock });
    if (mitWhere) {
        leftJoinMock.mockReturnValueOnce({ where: whereMock });
        whereMock.mockReturnValueOnce({ orderBy: orderByMock });
    } else {
        leftJoinMock.mockReturnValueOnce({ orderBy: orderByMock });
    }
    orderByMock.mockReturnValueOnce({ offset: offsetMock });
    offsetMock.mockReturnValueOnce({ limit: limitMock });

    // Gesamtzahl
    if (mitWhere) {
        fromMock.mockReturnValueOnce({ leftJoin: leftJoinMock });
        leftJoinMock.mockReturnValueOnce({ where: whereMock });
        whereMock.mockResolvedValueOnce([{ count: 1 }]);
    } else {
        fromMock.mockResolvedValueOnce([{ count: 1 }]);
    }
};

// oxlint-disable-next-line max-lines-per-function
describe('gast-service: find', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('findAll', async () => {
        // given
        mockDrizzleQuery(false);
        limitMock.mockResolvedValueOnce([{ gast: gastSelectMock, adresse: adresseSelectMock }]);

        // when
        const { content, totalElements } = await findAll(pageable);

        // then
        expect(content).toStrictEqual([gastMockDTO]);
        expect(totalElements).toBe(1);
    });

    test('find ohne Suchparameter', async () => {
        // given
        mockDrizzleQuery(false);
        limitMock.mockResolvedValueOnce([{ gast: gastSelectMock, adresse: adresseSelectMock }]);

        // when
        const { content } = await find({}, pageable);

        // then
        expect(content).toStrictEqual([gastMockDTO]);
    });

    test('find mit Suchparameter', async () => {
        // given
        mockDrizzleQuery(true);
        limitMock.mockResolvedValueOnce([{ gast: gastSelectMock, adresse: adresseSelectMock }]);

        // when
        const { content, totalElements } = await find({ nachname: 'Nagel', ort: 'Karl' }, pageable);

        // then
        expect(content).toStrictEqual([gastMockDTO]);
        expect(totalElements).toBe(1);
    });

    test('find ohne Treffer', async () => {
        // given
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ leftJoin: leftJoinMock });
        leftJoinMock.mockReturnValue({ where: whereMock });
        whereMock.mockReturnValue({ orderBy: orderByMock });
        orderByMock.mockReturnValue({ offset: offsetMock });
        offsetMock.mockReturnValue({ limit: limitMock });
        limitMock.mockResolvedValueOnce([]);

        // when / then
        await expect(find({ nachname: 'Gibtsnicht' }, pageable)).rejects.toThrow(NotFoundError);
    });

    test('find mit ungueltigem Suchparameter', async () => {
        // when / then
        await expect(find({ gibtsnicht: 'x' }, pageable)).rejects.toThrow(NotFoundError);
        expect(selectMock).not.toHaveBeenCalled();
    });
});

describe('find mit ungueltigen Werten', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test.each<Record<string, string>>([
        { treuestufe: 'abc' },
        { treuestufe: '12' },
        { hasNewsletter: 'xyz' },
        { nachname: 'a', treuestufe: '' },
    ])('NotFoundError ohne DB-Zugriff: %o', async (suchparameter) => {
        // when
        const result = find(suchparameter, { number: 0, size: 5 });

        // then
        await expect(result).rejects.toThrow(NotFoundError);
        expect(selectMock).not.toHaveBeenCalled();
    });
});
