import { describe, test } from 'vitest';
import { gastIdNichtVorhanden, gastIdVorhanden } from '../constants.mts';
import { client } from './client.mts';

describe('GET /gast/:id', () => {
    test.concurrent('Gast zu vorhandener ID', async ({ expect }) => {
        // when
        const { data, status } = await client.get(`/gast/${gastIdVorhanden}`);

        // then
        expect(status).toBe(200);
        expect(data.id).toBe(gastIdVorhanden);
        expect(data.nachname).toBe('Nagel');
        expect(data.adresse?.ort).toBe('Karlsruhe');
        expect(Array.isArray(data.buchungen)).toBe(true);
        expect(data.buchungen.length).toBeGreaterThan(0);
    });

    test.concurrent('ID ist keine Zahl', async ({ expect }) => {
        // when
        const { status } = await client.get('/gast/abc');

        // then
        expect(status).toBe(404);
    });

    test.concurrent('Kein Gast zu unbekannter ID', async ({ expect }) => {
        // when
        const { status } = await client.get(`/gast/${gastIdNichtVorhanden}`);

        // then
        expect(status).toBe(404);
    });

    test('If-None-Match mit aktuellem ETag liefert 304', async ({ expect }) => {
        // given
        const erste = await client.get(`/gast/${gastIdVorhanden}`);
        const etag = erste.headers['etag'] as string;

        // when
        const { status, data } = await client.get(`/gast/${gastIdVorhanden}`, {
            headers: { 'If-None-Match': etag },
        });

        // then
        expect(status).toBe(304);
        expect(data).toBe('');
    });
});
