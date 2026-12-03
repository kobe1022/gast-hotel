import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { UnauthorizedError } from './errors.mts';
import { app } from '../app.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { verifyMock } = vi.hoisted(() => {
    return { verifyMock: vi.fn<(token: string) => Promise<unknown>>() };
});

// vi.mock() bewirkt Hoisting
vi.mock(
    import('./token-verify.mts'),
    () => ({ verifyToken: verifyMock }) as unknown as typeof import('./token-verify.mts'),
);

const OK = 200;
const UNAUTHORIZED = 401;

const fetchMock = vi.fn<typeof fetch>();

const login = async (body: string) =>
    await app.request('/auth/token', {
        method: 'QUERY',
        headers: { 'Content-Type': 'application/json' },
        body,
    });

const me = async (authorization?: string) =>
    await app.request(
        '/auth/me',
        authorization === undefined ? {} : { headers: { Authorization: authorization } },
    );

// oxlint-disable-next-line max-lines-per-function
describe('auth-router', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('200 mit den Tokens von Keycloak', async () => {
        // given
        fetchMock.mockResolvedValueOnce(Response.json({ access_token: 'a.b.c' }));

        // when
        const response = await login('{"username":"admin","password":"p"}');

        // then
        expect(response.status).toBe(OK);
        await expect(response.json()).resolves.toStrictEqual({ access_token: 'a.b.c' });
    });

    test('401, wenn Keycloak die Anmeldung ablehnt', async () => {
        // given
        fetchMock.mockResolvedValueOnce(new Response('{}', { status: 400 }));

        // when
        const response = await login('{"username":"admin","password":"falsch"}');

        // then
        expect(response.status).toBe(UNAUTHORIZED);
    });

    test('401, wenn Keycloak nicht erreichbar ist', async () => {
        // given
        fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

        // when
        const response = await login('{"username":"admin","password":"p"}');

        // then
        expect(response.status).toBe(UNAUTHORIZED);
    });

    test.each(['{}', 'null', '{kein json'])('401 ohne Zugangsdaten: %s', async (body) => {
        // when
        const response = await login(body);

        // then
        expect(response.status).toBe(UNAUTHORIZED);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    test('Benutzername und Rollen zu einem gueltigen Token', async () => {
        // given
        verifyMock.mockResolvedValueOnce({
            preferred_username: 'admin',
            resource_access: { 'python-client': { roles: ['admin'] } },
        });

        // when
        const response = await me('Bearer a.b.c');

        // then
        expect(response.status).toBe(OK);
        await expect(response.json()).resolves.toStrictEqual({
            username: 'admin',
            rollen: ['admin'],
        });
        expect(verifyMock).toHaveBeenCalledWith('a.b.c');
    });

    test.each([undefined, 'Basic YWRtaW46cA=='])('401 ohne Bearer-Token: %s', async (header) => {
        // when
        const response = await me(header);

        // then
        expect(response.status).toBe(UNAUTHORIZED);
        expect(verifyMock).not.toHaveBeenCalled();
    });

    test('401 bei ungueltigem Token', async () => {
        // given
        verifyMock.mockRejectedValueOnce(new UnauthorizedError('Token nicht (mehr) gueltig'));

        // when
        const response = await me('Bearer x.y.z');

        // then
        expect(response.status).toBe(UNAUTHORIZED);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
    });
});
