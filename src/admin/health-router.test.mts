import { beforeEach, describe, expect, test, vi } from 'vitest';
import { app } from '../app.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { executeMock, mockedDb } = vi.hoisted(() => {
    const execute = vi.fn<(...args: unknown[]) => Promise<unknown>>();
    return { executeMock: execute, mockedDb: { db: { execute } } };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('../config/db.mts'), () => mockedDb as unknown as typeof import('../config/db.mts'));

const OK = 200;
const SERVICE_UNAVAILABLE = 503;

describe('GET /admin/health', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('liveness liefert immer 200', async () => {
        // when
        const response = await app.request('/admin/health/liveness');

        // then
        expect(response.status).toBe(OK);
        expect(await response.json()).toStrictEqual({ status: 'up' });
    });

    test('readiness liefert 200 wenn die DB erreichbar ist', async () => {
        // given
        executeMock.mockResolvedValueOnce(undefined);

        // when
        const response = await app.request('/admin/health/readiness');

        // then
        expect(response.status).toBe(OK);
        expect(await response.json()).toStrictEqual({ status: 'up' });
    });

    test('readiness liefert 503 wenn die DB nicht erreichbar ist', async () => {
        // given
        executeMock.mockRejectedValueOnce(new Error('ECONNREFUSED'));

        // when
        const response = await app.request('/admin/health/readiness');

        // then
        expect(response.status).toBe(SERVICE_UNAVAILABLE);
        expect(await response.json()).toStrictEqual({ status: 'down' });
    });
});
