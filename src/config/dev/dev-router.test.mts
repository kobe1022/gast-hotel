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

const { verifyMock } = vi.hoisted(() => {
    return { verifyMock: vi.fn<(token: string) => Promise<unknown>>() };
});
vi.mock(
    import('../../security/token-verify.mts'),
    () =>
        ({
            verifyToken: verifyMock,
        }) as unknown as typeof import('../../security/token-verify.mts'),
);

const rolle = (name: string) => {
    return { resource_access: { 'python-client': { roles: [name] } } };
};
const mitToken = { method: 'POST', headers: { Authorization: 'Bearer a.b.c' } };
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

const OK = 200;
const NOT_FOUND = 404;

describe('POST /dev/db_populate', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('200 und die DB wird neu geladen', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('admin'));

        // when
        const response = await app.request('/dev/db_populate', mitToken);

        // then
        expect(response.status).toBe(OK);
        await expect(response.json()).resolves.toStrictEqual({ db_populate: 'ok' });
        expect(populateMock).toHaveBeenCalledOnce();
    });

    test('401 ohne Token', async () => {
        // when
        const response = await app.request('/dev/db_populate', { method: 'POST' });

        // then
        expect(response.status).toBe(UNAUTHORIZED);
        expect(populateMock).not.toHaveBeenCalled();
    });

    test('403 mit der Rolle gast', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('gast'));

        // when
        const response = await app.request('/dev/db_populate', mitToken);

        // then
        expect(response.status).toBe(FORBIDDEN);
        expect(populateMock).not.toHaveBeenCalled();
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
