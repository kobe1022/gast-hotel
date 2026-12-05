import { type ErrorsType, type GraphQLQuery, type ResponseType } from './graphql.mts';
import { beforeAll, describe, test } from 'vitest';
import { emailVorhanden, randomEmail, randomUsername } from '../constants.mts';
import { client } from './client.mts';
import { getToken } from './token.mts';

const OK = 200;

type Create = { create: { id: string } };

const neuerGast = (email: string, nachname = 'Neumann'): GraphQLQuery => {
    return {
        query: `
        mutation {
            create(
                input: {
                    vorname: "Integrationstest"
                    nachname: "${nachname}"
                    email: "${email}"
                    treuestufe: 1
                    hasNewsletter: false
                    geburtsdatum: "1990-01-31"
                    username: "${randomUsername('gql')}"
                    adresse: { plz: "76133", ort: "Karlsruhe" }
                    buchungen: []
                }
            ) {
                id
            }
        }
    `,
    };
};

const aendern = (id: string, version: number, email: string): GraphQLQuery => {
    return {
        query: `
            mutation {
                update(
                    input: {
                        id: "${id}"
                        version: ${version}
                        vorname: "Geaendert"
                        nachname: "Neumann"
                        email: "${email}"
                        treuestufe: 2
                        hasNewsletter: true
                        geburtsdatum: "1990-01-31"
                    }
                ) {
                    version
                }
            }
        `,
    };
};

const loeschen = (id: string): GraphQLQuery => {
    return { query: `mutation { delete(id: "${id}") { success } }` };
};

const bearer = (token: string) => {
    return { headers: { Authorization: `Bearer ${token}` } };
};

const fehlerCodes = (errors: ErrorsType | undefined) =>
    errors?.map(({ extensions }) => extensions.code);

// oxlint-disable-next-line max-lines-per-function
describe('GraphQL Mutation', () => {
    let tokenAdmin: string;
    let tokenGast: string;

    beforeAll(async () => {
        tokenAdmin = await getToken('admin', 'p');
        tokenGast = await getToken('lbecker', 'p');
    });

    test('Neuer Gast als admin', async ({ expect }) => {
        // given
        const mutation = neuerGast(randomEmail('gql'));

        // when
        const { status, data } = await client.post<ResponseType<Create>>(
            '',
            mutation,
            bearer(tokenAdmin),
        );

        // then
        expect(status).toBe(OK);
        expect(data.errors).toBeUndefined();
        expect(data.data?.create.id).toMatch(/^[1-9]\d*$/u);

        // cleanup: die Tests fuer REST erwarten nur die Testdaten
        await client.post(
            '',
            { query: `mutation { delete(id: "${data.data?.create.id}") { success } }` },
            bearer(tokenAdmin),
        );
    });

    test.for([
        { name: 'mit ungueltigen Daten', email: 'falsch', nachname: 'neumann' },
        { name: 'mit vorhandener E-Mail', email: emailVorhanden, nachname: 'Neumann' },
    ])('Neuer Gast $name', async ({ email, nachname }, { expect }) => {
        // when
        const { data } = await client.post<ResponseType<Create>>(
            '',
            neuerGast(email, nachname),
            bearer(tokenAdmin),
        );

        // then
        expect(fehlerCodes(data.errors)).toStrictEqual(['BAD_USER_INPUT']);
    });

    test('Neuer Gast ohne Token', async ({ expect }) => {
        // when
        const { data } = await client.post<ResponseType<Create>>('', neuerGast(randomEmail('gql')));

        // then
        expect(fehlerCodes(data.errors)).toStrictEqual(['UNAUTHENTICATED']);
    });

    test('Neuer Gast mit falschem Token', async ({ expect }) => {
        // when
        const { data } = await client.post<ResponseType<Create>>(
            '',
            neuerGast(randomEmail('gql')),
            bearer('falsch'),
        );

        // then
        expect(fehlerCodes(data.errors)).toStrictEqual(['UNAUTHENTICATED']);
    });

    test('Neuer Gast mit der Rolle gast ist verboten', async ({ expect }) => {
        // when
        const { data } = await client.post<ResponseType<Create>>(
            '',
            neuerGast(randomEmail('gql')),
            bearer(tokenGast),
        );

        // then
        expect(fehlerCodes(data.errors)).toStrictEqual(['FORBIDDEN']);
    });

    test('Anmeldung mit falschem Passwort', async ({ expect }) => {
        // given
        const mutation: GraphQLQuery = {
            query: 'mutation { token(username: "admin", password: "falsch") { access_token } }',
        };

        // when
        const { data } = await client.post<ResponseType<unknown>>('', mutation);

        // then
        expect(fehlerCodes(data.errors)).toStrictEqual(['BAD_USER_INPUT']);
    });

    test('Aendern und Loeschen als admin', async ({ expect }) => {
        // given
        const email = randomEmail('gql');
        const angelegt = await client.post<ResponseType<Create>>(
            '',
            neuerGast(email),
            bearer(tokenAdmin),
        );
        const id = angelegt.data.data?.create.id;

        // when
        const geaendert = await client.post<ResponseType<{ update: { version: number } }>>(
            '',
            aendern(`${id}`, 0, email),
            bearer(tokenAdmin),
        );
        const veraltet = await client.post<ResponseType<unknown>>(
            '',
            aendern(`${id}`, 0, email),
            bearer(tokenAdmin),
        );
        const geloescht = await client.post<ResponseType<{ delete: { success: boolean } }>>(
            '',
            loeschen(`${id}`),
            bearer(tokenAdmin),
        );

        // then
        expect(geaendert.data.data?.update.version).toBe(1);
        expect(fehlerCodes(veraltet.data.errors)).toStrictEqual(['BAD_USER_INPUT']);
        expect(geloescht.data.data?.delete.success).toBe(true);
    });

    test.for([aendern('20', 0, 'neu@example.com'), loeschen('60')])(
        'Aendern oder Loeschen mit der Rolle gast ist verboten',
        async (mutation, { expect }) => {
            // when
            const { data } = await client.post<ResponseType<unknown>>(
                '',
                mutation,
                bearer(tokenGast),
            );

            // then
            expect(fehlerCodes(data.errors)).toStrictEqual(['FORBIDDEN']);
        },
    );
});
