import { client } from './client.mts';

/** Bei der laufenden App anmelden und das Access Token zurückgeben (#43). */
export const token = async (username: string, password: string): Promise<string> => {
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
