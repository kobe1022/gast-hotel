import { NotFoundError, VersionOutdatedError } from '../service/errors.mts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { app } from '../../app.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { updateMock, mockedWriteService } = vi.hoisted(() => {
    const update = vi.fn<(...args: unknown[]) => Promise<number>>();
    return { updateMock: update, mockedWriteService: { insert: vi.fn(), update } };
});

// vi.mock() bewirkt Hoisting
vi.mock(
    import('../service/gast-write-service.mts'),
    () => mockedWriteService as unknown as typeof import('../service/gast-write-service.mts'),
);

// Hoisting: wird an den (Datei-) Anfang verschoben
const { verifyTokenMock, mockedTokenVerify } = vi.hoisted(() => {
    const verifyToken = vi.fn<(token: string) => Promise<unknown>>();
    return { verifyTokenMock: verifyToken, mockedTokenVerify: { verifyToken } };
});

// vi.mock() bewirkt Hoisting
vi.mock(
    import('../../security/token-verify.mts'),
    () => mockedTokenVerify as unknown as typeof import('../../security/token-verify.mts'),
);

const ID = 1000;
const NO_CONTENT = 204;
const NOT_FOUND = 404;
const PRECONDITION_FAILED = 412;
const UNPROCESSABLE_CONTENT = 422;
const PRECONDITION_REQUIRED = 428;
const NEUE_VERSION = 3;

const gastUpdate = {
    vorname: 'Alexander',
    nachname: 'Nagel',
    email: 'alexander.nagel@acme.com',
    treuestufe: 4,
    hasNewsletter: false,
    geburtsdatum: '1990-01-02',
};

const put = async (id: string, headers: Record<string, string>, body: unknown) =>
    await app.request(`/gast/${id}`, {
        method: 'PUT',
        headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(body),
    });

// oxlint-disable-next-line max-lines-per-function
describe('PUT /gast/:id', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        verifyTokenMock.mockResolvedValue({
            resource_access: { 'python-client': { roles: ['admin'] } },
        });
    });

    test('204 mit neuer Version im ETag', async () => {
        // given
        updateMock.mockResolvedValueOnce(NEUE_VERSION);

        // when
        const response = await put('1000', { 'If-Match': '"2"' }, gastUpdate);

        // then
        expect(response.status).toBe(NO_CONTENT);
        expect(response.headers.get('ETag')).toBe(`"${NEUE_VERSION}"`);
        expect(updateMock).toHaveBeenCalledWith(ID, gastUpdate, '"2"');
    });

    test('428 ohne If-Match', async () => {
        // when
        const response = await put('1000', {}, gastUpdate);

        // then
        expect(response.status).toBe(PRECONDITION_REQUIRED);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        expect(updateMock).not.toHaveBeenCalled();
    });

    test('412 bei veralteter Version', async () => {
        // given
        updateMock.mockRejectedValueOnce(new VersionOutdatedError(1));

        // when
        const response = await put('1000', { 'If-Match': '"1"' }, gastUpdate);

        // then
        expect(response.status).toBe(PRECONDITION_FAILED);
    });

    test('422 bei ungueltigen Daten', async () => {
        // when
        const response = await put('1000', { 'If-Match': '"2"' }, { ...gastUpdate, email: 'x' });

        // then
        expect(response.status).toBe(UNPROCESSABLE_CONTENT);
        expect(updateMock).not.toHaveBeenCalled();
    });

    test('404 bei nicht vorhandenem Gast', async () => {
        // given
        updateMock.mockRejectedValueOnce(new NotFoundError('Kein Gast mit ID 999999'));

        // when
        const response = await put('999999', { 'If-Match': '"0"' }, gastUpdate);

        // then
        expect(response.status).toBe(NOT_FOUND);
    });
});
