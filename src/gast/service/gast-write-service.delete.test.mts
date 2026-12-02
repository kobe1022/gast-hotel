import { beforeEach, describe, expect, test, vi } from 'vitest';
import { deleteFn } from './gast-write-service.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { selectMock, fromMock, whereMock, limitMock, deleteMock, returningMock, transactionMock } =
    vi.hoisted(() => {
        return {
            selectMock: vi.fn<(...args: unknown[]) => unknown>(),
            fromMock: vi.fn<(...args: unknown[]) => unknown>(),
            whereMock: vi.fn<(...args: unknown[]) => unknown>(),
            limitMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),

            deleteMock: vi.fn<(...args: unknown[]) => unknown>(),
            returningMock: vi.fn<(...args: unknown[]) => Promise<unknown>>(),

            transactionMock:
                vi.fn<
                    (
                        work: (tx: { delete: (...args: unknown[]) => unknown }) => Promise<unknown>,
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

const ID = 1000;

describe('gast-write-service: delete', () => {
    beforeEach(() => {
        vi.resetAllMocks();

        // existsById: select -> from -> where -> limit
        selectMock.mockReturnValue({ from: fromMock });
        fromMock.mockReturnValue({ where: whereMock });
        whereMock.mockReturnValue({ limit: limitMock });

        // Transaktion mit delete -> where -> returning
        transactionMock.mockImplementation(async (work) => await work({ delete: deleteMock }));
        deleteMock.mockReturnValue({ where: whereMock });
    });

    test('vorhandener Gast', async () => {
        // given
        limitMock.mockResolvedValueOnce([{ id: ID }]);
        whereMock
            .mockReturnValueOnce({ limit: limitMock })
            .mockReturnValueOnce({ returning: returningMock });
        returningMock.mockResolvedValueOnce([{ id: ID }]);

        // when
        const deleted = await deleteFn(ID);

        // then
        expect(deleted).toBe(true);
        expect(deleteMock).toHaveBeenCalledOnce();
    });

    test('nicht vorhandener Gast', async () => {
        // given
        limitMock.mockResolvedValueOnce([]);

        // when
        const deleted = await deleteFn(ID);

        // then
        expect(deleted).toBe(false);
        expect(transactionMock).not.toHaveBeenCalled();
    });
});
