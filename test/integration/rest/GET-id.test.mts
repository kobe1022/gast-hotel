import { authHeaders, getToken } from './token.mts';
import { beforeAll, describe, test } from 'vitest';
import { gastIdNichtVorhanden, gastIdVorhanden } from '../constants.mts';
import { type AxiosHeaders } from 'axios';
import { client } from './client.mts';

// oxlint-disable-next-line max-lines-per-function
describe('GET /gast/:id', () => {
    let token: string;
    let headers: AxiosHeaders;

    beforeAll(async () => {
        token = await getToken('admin', 'p');
        headers = authHeaders(token);
    });

    test.concurrent('Gast zu vorhandener ID', async ({ expect }) => {
        // when
        const { data, status } = await client.get(`/gast/${gastIdVorhanden}`, { headers });

        // then
        expect(status).toBe(200);
        expect(data.id).toBe(gastIdVorhanden);
        expect(data.nachname).toBe('Becker');
        expect(data.adresse?.ort).toBe('Augsburg');
        expect(Array.isArray(data.buchungen)).toBe(true);
        expect(data.buchungen.length).toBeGreaterThan(0);
    });

    test.concurrent('ID ist keine Zahl', async ({ expect }) => {
        // when
        const { status } = await client.get('/gast/abc', { headers });

        // then
        expect(status).toBe(404);
    });

    test.concurrent('Kein Gast zu unbekannter ID', async ({ expect }) => {
        // when
        const { status } = await client.get(`/gast/${gastIdNichtVorhanden}`, { headers });

        // then
        expect(status).toBe(404);
    });

    test('If-None-Match mit aktuellem ETag liefert 304', async ({ expect }) => {
        // given
        const erste = await client.get(`/gast/${gastIdVorhanden}`, { headers });
        const etag = erste.headers['etag'] as string;

        // when
        const { status, data } = await client.get(`/gast/${gastIdVorhanden}`, {
            headers: authHeaders(token).set('If-None-Match', etag),
        });

        // then
        expect(status).toBe(304);
        expect(data).toBe('');
    });

    test.concurrent('Gast lesen ohne Token', async ({ expect }) => {
        // when
        const { status } = await client.get(`/gast/${gastIdVorhanden}`);

        // then
        expect(status).toBe(401);
    });

    test.concurrent('Gast lesen mit falschem Token', async ({ expect }) => {
        // when
        const { status } = await client.get(`/gast/${gastIdVorhanden}`, {
            headers: authHeaders('FALSCHER_TOKEN'),
        });

        // then
        expect(status).toBe(401);
    });

    test('Gast lesen mit der Rolle gast ist erlaubt', async ({ expect }) => {
        // given
        const headersGast = authHeaders(await getToken('lbecker', 'p'));

        // when
        const { status } = await client.get(`/gast/${gastIdVorhanden}`, { headers: headersGast });

        // then
        expect(status).toBe(200);
    });

    test.concurrent.for(['20abc', '99999999999'])('Ungueltige ID %s', async (id, { expect }) => {
        // when
        const { status } = await client.get(`/gast/${id}`, { headers });

        // then
        expect(status).toBe(404);
    });
});
