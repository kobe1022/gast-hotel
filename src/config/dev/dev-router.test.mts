import { beforeEach, describe, expect, test, vi } from 'vitest';
import { app } from '../../app.mts';
import { isPopulateAllowed } from './populate-allowed.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { populateMock } = vi.hoisted(() => {
    return { populateMock: vi.fn<() => Promise<void>>() };
});

// vi.mock() bewirkt Hoisting
vi.mock(import('./db-populate.mts'), () => {
    return { populate: populateMock };
});

const OK = 200;
const NOT_FOUND = 404;

describe('POST /dev/db_populate', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('200 und die DB wird neu geladen', async () => {
        // when
        const response = await app.request('/dev/db_populate', { method: 'POST' });

        // then
        expect(response.status).toBe(OK);
        await expect(response.json()).resolves.toStrictEqual({ db_populate: 'ok' });
        expect(populateMock).toHaveBeenCalledOnce();
    });

    test('404 bei GET', async () => {
        // when
        const response = await app.request('/dev/db_populate');

        // then
        expect(response.status).toBe(NOT_FOUND);
        expect(populateMock).not.toHaveBeenCalled();
    });
});

describe('isPopulateAllowed', () => {
    test.each(['development', 'test'] as const)('erlaubt bei NODE_ENV=%s', (nodeEnv) => {
        expect(isPopulateAllowed(nodeEnv, true)).toBe(true);
    });

    test.each(['production', 'PRODUCTION'] as const)('verboten bei NODE_ENV=%s', (nodeEnv) => {
        expect(isPopulateAllowed(nodeEnv, true)).toBe(false);
    });

    test('verboten ohne db.populate', () => {
        expect(isPopulateAllowed('development', false)).toBe(false);
    });
});
