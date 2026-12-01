import { beforeEach, describe, expect, test, vi } from 'vitest';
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

describe('gast-service: findById', () => {
    beforeEach(() => {
        vi.resetAllMocks();

        // Mocking der Drizzle-Abfrage mit dem Ergebnis des Left Joins
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ leftJoin: leftJoinMock });
        leftJoinMock.mockReturnValue({ where: whereMock });
        whereMock.mockReturnValue({ limit: limitMock });
    });

    test('id vorhanden', async () => {
        // given
        const id = 1000;
        const gast = { id, nachname: 'Nagel' };
        const adresse = { plz: '76133', ort: 'Karlsruhe' };
        limitMock.mockResolvedValueOnce([{ gast, adresse }]);

        // when
        const result = await findById(id);

        // then
        expect(result).toStrictEqual({ ...gast, adresse });
    });

    test('id nicht vorhanden', async () => {
        // given
        const id = 999_999;
        limitMock.mockResolvedValueOnce([]);

        // when / then
        await expect(findById(id)).rejects.toThrow(NotFoundError);
    });
});
