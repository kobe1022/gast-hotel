import { authHeaders, getToken } from './token.mts';
import { beforeAll, describe, test } from 'vitest';
import { type AxiosHeaders } from 'axios';
import { client } from './client.mts';
import { neuerGast } from './neuer-gast.mts';

const NO_CONTENT = 204;
const NOT_FOUND = 404;

// oxlint-disable-next-line max-lines-per-function
describe('DELETE /gast/:id', () => {
    let token: string;
    let headers: AxiosHeaders;

    beforeAll(async () => {
        token = await getToken('admin', 'p');
        headers = authHeaders(token);
    });

    test('Vorhandener Gast wird geloescht', async ({ expect }) => {
        // given
        const { headers: antwort } = await client.post('/gast', neuerGast('itdel1'), { headers });
        const location = antwort['location'] as string;

        // when
        const { status } = await client.delete(location, { headers });

        // then
        expect(status).toBe(NO_CONTENT);

        const danach = await client.get(location, { headers });

        expect(danach.status).toBe(NOT_FOUND);
    });

    test('Erneutes Loeschen ist idempotent', async ({ expect }) => {
        // given
        const { headers: antwort } = await client.post('/gast', neuerGast('itdel2'), { headers });
        const location = antwort['location'] as string;
        await client.delete(location, { headers });

        // when: nochmal loeschen
        const { status } = await client.delete(location, { headers });

        // then
        expect(status).toBe(NO_CONTENT);
    });

    test('Zu grosse ID liefert ebenfalls 204', async ({ expect }) => {
        // when
        const { status } = await client.delete('/gast/99999999999', { headers });

        // then
        expect(status).toBe(204);
    });

    test('Ungueltige ID liefert ebenfalls 204', async ({ expect }) => {
        // when
        const { status } = await client.delete('/gast/abc', { headers });

        // then
        expect(status).toBe(NO_CONTENT);
    });

    test.concurrent('Loeschen ohne Token', async ({ expect }) => {
        // when
        const { status } = await client.delete('/gast/60');

        // then
        expect(status).toBe(401);
    });

    test.concurrent('Loeschen mit falschem Token', async ({ expect }) => {
        // when
        const { status } = await client.delete('/gast/60', {
            headers: authHeaders('FALSCHER_TOKEN'),
        });

        // then
        expect(status).toBe(401);
    });

    test('Loeschen mit der Rolle gast ist verboten', async ({ expect }) => {
        // given
        const headersGast = authHeaders(await getToken('lbecker', 'p'));

        // when
        const { status } = await client.delete('/gast/60', { headers: headersGast });

        // then
        expect(status).toBe(403);
    });
});
