import { beforeEach, describe, expect, test, vi } from 'vitest';
import { NotFoundError } from '../service/errors.mts';
import { app } from '../../app.mts';

// Hoisting: wird an den (Datei-) Anfang verschoben
const { deleteMock, findByIdMock, findMock, insertMock, updateMock, verifyMock } = vi.hoisted(
    () => {
        return {
            deleteMock: vi.fn<(id: number) => Promise<boolean>>(),
            updateMock: vi.fn<(id: number, gast: unknown, version: string) => Promise<number>>(),
            findByIdMock: vi.fn<(id: number) => Promise<unknown>>(),
            findMock: vi.fn<(suchparameter: unknown, pageable: unknown) => Promise<unknown>>(),
            insertMock: vi.fn<(gast: unknown) => Promise<number>>(),
            verifyMock: vi.fn<(token: string) => Promise<unknown>>(),
        };
    },
);

// vi.mock() bewirkt Hoisting
vi.mock(
    import('../service/gast-service.mts'),
    () =>
        ({
            findById: findByIdMock,
            find: findMock,
        }) as unknown as typeof import('../service/gast-service.mts'),
);
vi.mock(
    import('../service/gast-write-service.mts'),
    () =>
        ({
            insert: insertMock,
            update: updateMock,
            deleteFn: deleteMock,
        }) as unknown as typeof import('../service/gast-write-service.mts'),
);
vi.mock(
    import('../../security/token-verify.mts'),
    () =>
        ({
            verifyToken: verifyMock,
        }) as unknown as typeof import('../../security/token-verify.mts'),
);

type Result = {
    data?: Record<string, unknown> | null;
    errors?: { message: string; extensions: { code: string } }[];
};

const graphql = async (query: string, authorization?: string) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authorization !== undefined) {
        headers['Authorization'] = authorization;
    }
    const response = await app.request('/graphql', {
        method: 'POST',
        headers,
        body: JSON.stringify({ query }),
    });
    return (await response.json()) as Result;
};

const NEUER_GAST = `mutation {
    create(input: {
        vorname: "Anna", nachname: "Neumann", email: "anna@example.com",
        treuestufe: 2, hasNewsletter: true, geburtsdatum: "1992-03-15",
        homepage: null, username: "anna",
        adresse: { plz: "76133", ort: "Karlsruhe" }, buchungen: []
    }) { id }
}`;

const rolle = (name: string) => {
    return { resource_access: { 'python-client': { roles: [name] } } };
};

const ID_NEU = 80;
const ID_GEAENDERT = 20;

const AENDERN = `mutation {
    update(input: {
        id: "20", version: 0, vorname: "Lena", nachname: "Becker",
        email: "lena@example.com", treuestufe: 3, hasNewsletter: false,
        geburtsdatum: "1992-03-15"
    }) { version }
}`;
const LOESCHEN = 'mutation { delete(id: "20") { success } }';

// oxlint-disable-next-line max-lines-per-function
describe('graphql', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('Gast zur ID', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('gast'));
        findByIdMock.mockResolvedValueOnce({ id: 20, nachname: 'Becker' });

        // when
        const { data } = await graphql('{ gast(id: "20") { id nachname } }', 'Bearer a.b.c');

        // then
        expect(data).toStrictEqual({ gast: { id: '20', nachname: 'Becker' } });
    });

    test.each(['999999', 'xy', '20abc'])('BAD_USER_INPUT zur ID %s', async (id) => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('gast'));
        findByIdMock.mockRejectedValueOnce(new NotFoundError('Kein Gast'));

        // when
        const { errors } = await graphql(`{ gast(id: "${id}") { id } }`, 'Bearer a.b.c');

        // then
        expect(errors?.[0]?.extensions.code).toBe('BAD_USER_INPUT');
    });

    test('Suchparameter werden an den Service gegeben', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('gast'));
        findMock.mockResolvedValueOnce({ content: [], totalElements: 0 });

        // when
        await graphql(
            '{ gaeste(input: {treuestufe: 2, hasNewsletter: true}) { id } }',
            'Bearer a.b.c',
        );

        // then
        expect(findMock).toHaveBeenCalledWith(
            { treuestufe: '2', hasNewsletter: 'true' },
            { number: 0, size: 100 },
        );
    });

    test('Neuanlegen mit der Rolle admin', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('admin'));
        insertMock.mockResolvedValueOnce(ID_NEU);

        // when
        const { data } = await graphql(NEUER_GAST, 'Bearer a.b.c');

        // then
        expect(data).toStrictEqual({ create: { id: String(ID_NEU) } });
    });

    test.each<[string, string | undefined]>([
        ['UNAUTHENTICATED', undefined],
        ['FORBIDDEN', 'Bearer a.b.c'],
    ])('Neuanlegen: %s', async (code, authorization) => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('gast'));

        // when
        const { errors } = await graphql(NEUER_GAST, authorization);

        // then
        expect(errors?.[0]?.extensions.code).toBe(code);
        expect(insertMock).not.toHaveBeenCalled();
    });

    test('Neuanlegen mit ungueltigen Daten', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('admin'));

        // when
        const { errors } = await graphql(
            NEUER_GAST.replace('anna@example.com', 'falsch'),
            'Bearer a.b.c',
        );

        // then
        expect(errors?.[0]?.extensions.code).toBe('BAD_USER_INPUT');
        expect(insertMock).not.toHaveBeenCalled();
    });

    test('Aendern mit der Rolle admin', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('admin'));
        updateMock.mockResolvedValueOnce(1);

        // when
        const { data } = await graphql(AENDERN, 'Bearer a.b.c');

        // then
        expect(data).toStrictEqual({ update: { version: 1 } });
        expect(updateMock).toHaveBeenCalledWith(ID_GEAENDERT, expect.anything(), '"0"');
    });

    test('Loeschen mit der Rolle admin', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('admin'));
        deleteMock.mockResolvedValueOnce(true);

        // when
        const { data } = await graphql(LOESCHEN, 'Bearer a.b.c');

        // then
        expect(data).toStrictEqual({ delete: { success: true } });
    });

    test.each([AENDERN, LOESCHEN])('FORBIDDEN mit der Rolle gast', async (mutation) => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('gast'));

        // when
        const { errors } = await graphql(mutation, 'Bearer a.b.c');

        // then
        expect(errors?.[0]?.extensions.code).toBe('FORBIDDEN');
        expect(updateMock).not.toHaveBeenCalled();
        expect(deleteMock).not.toHaveBeenCalled();
    });

    test.each(['{ gast(id: "20") { email } }', '{ gaeste { email } }'])(
        'Lesen ohne Token: %s',
        async (query) => {
            // when
            const { errors } = await graphql(query);

            // then
            expect(errors?.[0]?.extensions.code).toBe('UNAUTHENTICATED');
            expect(findByIdMock).not.toHaveBeenCalled();
            expect(findMock).not.toHaveBeenCalled();
        },
    );

    test('interne Fehler verraten keine Details', async () => {
        // given
        verifyMock.mockResolvedValueOnce(rolle('gast'));
        findByIdMock.mockRejectedValueOnce(new Error('geheim'));

        // when
        const { errors } = await graphql('{ gast(id: "20") { id } }', 'Bearer a.b.c');

        // then
        expect(errors?.[0]?.message).toBe('Interner Fehler');
    });
});
