import { beforeEach, describe, expect, test, vi } from 'vitest';
import { app } from '../../app.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { deleteFnMock, mockedWriteService } = vi.hoisted(() => {
    const deleteFn = vi.fn<(...args: unknown[]) => Promise<boolean>>();
    return {
        deleteFnMock: deleteFn,
        mockedWriteService: { insert: vi.fn(), update: vi.fn(), deleteFn },
    };
});

// vi.mock() bewirkt Hoisting
vi.mock(
    import('../service/gast-write-service.mts'),
    () => mockedWriteService as unknown as typeof import('../service/gast-write-service.mts'),
);

const ID = 1000;
const NO_CONTENT = 204;

describe('DELETE /gast/:id', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('204 bei vorhandenem Gast', async () => {
        // given
        deleteFnMock.mockResolvedValueOnce(true);

        // when
        const response = await app.request(`/gast/${ID}`, { method: 'DELETE' });

        // then
        expect(response.status).toBe(NO_CONTENT);
        expect(deleteFnMock).toHaveBeenCalledWith(ID);
    });

    test('204 auch bei nicht vorhandenem Gast', async () => {
        // given
        deleteFnMock.mockResolvedValueOnce(false);

        // when
        const response = await app.request('/gast/999999', { method: 'DELETE' });

        // then
        expect(response.status).toBe(NO_CONTENT);
    });

    test('204 bei ungueltiger ID ohne Zugriff auf den Service', async () => {
        // when
        const response = await app.request('/gast/xy', { method: 'DELETE' });

        // then
        expect(response.status).toBe(NO_CONTENT);
        expect(deleteFnMock).not.toHaveBeenCalled();
    });
});
