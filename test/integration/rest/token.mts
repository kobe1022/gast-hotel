import { AxiosHeaders } from 'axios';
import { BEARER } from '../constants.mts';
import { client } from './client.mts';

/** Bei der laufenden App anmelden und das Access Token zurückgeben. */
export const getToken = async (username: string, password: string): Promise<string> => {
    // auth-router.mts registriert den Login mit der HTTP-Methode QUERY, nicht POST
    const { data, status } = await client.request({
        method: 'query',
        url: '/auth/token',
        data: { username, password },
    });
    if (status !== 200) {
        throw new Error(`Anmeldung fuer ${username} fehlgeschlagen: Status ${status}`);
    }
    return (data as { access_token: string }).access_token;
};

/** Header `Authorization` mit dem Access Token. */
export const authHeaders = (token: string) => {
    const headers = new AxiosHeaders();
    headers.setAuthorization(`${BEARER} ${token}`);
    return headers;
};
