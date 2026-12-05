import { type GraphQLQuery, type ResponseType } from './graphql.mts';
import { client } from './client.mts';

/** Mit der Mutation `token` anmelden und das Access Token zurueckgeben. */
export const getToken = async (username: string, password: string): Promise<string> => {
    const mutation: GraphQLQuery = {
        query: `mutation { token(username: "${username}", password: "${password}") { access_token } }`,
    };

    const { data } = await client.post<ResponseType<{ token: { access_token: string } }>>(
        '',
        mutation,
    );

    const accessToken = data.data?.token.access_token;
    if (accessToken === undefined) {
        throw new Error(`Anmeldung fuer ${username} mit GraphQL fehlgeschlagen`);
    }
    return accessToken;
};
