import { beforeEach, describe, expect, test, vi } from 'vitest';
import { EmailExistsError } from '../service/errors.mts';
import { app } from '../../app.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { insertMock, mockedWriteService } = vi.hoisted(() => {
    const insert = vi.fn<(...args: unknown[]) => Promise<number>>();
    return { insertMock: insert, mockedWriteService: { insert } };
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

const ID = 1234;
const CREATED = 201;
const BAD_REQUEST = 400;
const UNPROCESSABLE_CONTENT = 422;

const gastNeu = {
    vorname: 'Anna',
    nachname: 'Neumann',
    email: 'anna.neumann@acme.com',
    treuestufe: 2,
    hasNewsletter: true,
    geburtsdatum: '1992-03-15',
    username: 'aneumann',
    adresse: { plz: '76133', ort: 'Karlsruhe' },
    buchungen: [],
};

const post = async (body: string) =>
    await app.request('/gast', {
        method: 'POST',
        headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
        body,
    });

describe('POST /gast', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        verifyTokenMock.mockResolvedValue({
            resource_access: { 'python-client': { roles: ['admin'] } },
        });
    });

    test('201 mit Location-Header', async () => {
        // given
        insertMock.mockResolvedValueOnce(ID);

        // when
        const response = await post(JSON.stringify(gastNeu));

        // then
        expect(response.status).toBe(CREATED);
        expect(response.headers.get('Location')).toMatch(new RegExp(`/gast/${ID}$`, 'u'));
    });

    test('422 mit Liste der Fehler bei ungueltigen Daten', async () => {
        // when
        const response = await post(JSON.stringify({ ...gastNeu, email: 'keine-email' }));

        // then
        expect(response.status).toBe(UNPROCESSABLE_CONTENT);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        const { detail } = (await response.json()) as { detail: { path: string[] }[] };
        expect(detail.map((issue) => issue.path[0])).toStrictEqual(['email']);
        expect(insertMock).not.toHaveBeenCalled();
    });

    test('422 bei bereits existierender E-Mail-Adresse', async () => {
        // given
        insertMock.mockRejectedValueOnce(new EmailExistsError(gastNeu.email));

        // when
        const response = await post(JSON.stringify(gastNeu));

        // then
        expect(response.status).toBe(UNPROCESSABLE_CONTENT);
    });

    test('400 bei ungueltigem JSON', async () => {
        // when
        const response = await post('{kein json');

        // then
        expect(response.status).toBe(BAD_REQUEST);
    });
});
