import { type ErrorsType, type GraphQLQuery, type ResponseType } from './graphql.mts';
import { beforeAll, describe, test } from 'vitest';
import { emailVorhanden, gastIdNichtVorhanden, gastIdVorhanden } from '../constants.mts';
import { client } from './client.mts';
import { getToken } from './token.mts';

const OK = 200;

type Gast = {
    nachname: string;
    email: string;
    adresse: { ort: string };
    buchungen?: { waehrung: string }[];
};

const fehlerCodes = (errors: ErrorsType | undefined) =>
    errors?.map(({ extensions }) => extensions.code);

// oxlint-disable-next-line max-lines-per-function
describe('GraphQL Query', () => {
    let auth: { headers: { Authorization: string } };

    beforeAll(async () => {
        auth = { headers: { Authorization: `Bearer ${await getToken('lbecker', 'p')}` } };
    });

    test('Gast zu vorhandener ID mit Adresse und Buchungen', async ({ expect }) => {
        // given
        const query: GraphQLQuery = {
            query: `{ gast(id: "${gastIdVorhanden}") { nachname email adresse { ort } buchungen { waehrung } } }`,
        };

        // when
        const { status, data } = await client.post<ResponseType<{ gast: Gast }>>('', query, auth);

        // then
        expect(status).toBe(OK);
        expect(data.errors).toBeUndefined();
        expect(data.data?.gast.adresse.ort).toBeDefined();
        expect(data.data?.gast.buchungen?.length).toBeGreaterThan(0);
    });

    test('Gast zu nicht-vorhandener ID', async ({ expect }) => {
        // given
        const query: GraphQLQuery = { query: `{ gast(id: "${gastIdNichtVorhanden}") { email } }` };

        // when
        const { status, data } = await client.post<ResponseType<{ gast: Gast }>>('', query, auth);

        // then
        expect(status).toBe(OK);
        expect(fehlerCodes(data.errors)).toStrictEqual(['BAD_USER_INPUT']);
    });

    test('Suche mit E-Mail', async ({ expect }) => {
        // given
        const query: GraphQLQuery = {
            query: `{ gaeste(input: { email: "${emailVorhanden}" }) { email } }`,
        };

        // when
        const { status, data } = await client.post<ResponseType<{ gaeste: Gast[] }>>(
            '',
            query,
            auth,
        );

        // then
        expect(status).toBe(OK);
        expect(data.errors).toBeUndefined();
        expect(data.data?.gaeste.map(({ email }) => email)).toStrictEqual([emailVorhanden]);
    });

    test('Suche mit Teil des Nachnamens', async ({ expect }) => {
        expect.hasAssertions();

        // given
        const query: GraphQLQuery = {
            query: '{ gaeste(input: { nachname: "ecke" }) { nachname } }',
        };

        // when
        const { status, data } = await client.post<ResponseType<{ gaeste: Gast[] }>>(
            '',
            query,
            auth,
        );

        // then
        expect(status).toBe(OK);

        const nachnamen = data.data?.gaeste.map(({ nachname }) => nachname) ?? [];

        expect(nachnamen.length).toBeGreaterThan(0);

        for (const nachname of nachnamen) {
            expect(nachname.toLowerCase()).toContain('ecke');
        }
    });

    test('Suche ohne Treffer', async ({ expect }) => {
        // given
        const query: GraphQLQuery = { query: '{ gaeste(input: { nachname: "Xyz" }) { email } }' };

        // when
        const { status, data } = await client.post<ResponseType<{ gaeste: Gast[] }>>(
            '',
            query,
            auth,
        );

        // then
        expect(status).toBe(OK);
        expect(fehlerCodes(data.errors)).toStrictEqual(['BAD_USER_INPUT']);
    });

    test('Lesen ohne Token', async ({ expect }) => {
        // when
        const { data } = await client.post<ResponseType<unknown>>('', {
            query: `{ gast(id: "${gastIdVorhanden}") { email } }`,
        });

        // then
        expect(fehlerCodes(data.errors)).toStrictEqual(['UNAUTHENTICATED']);
    });
});
