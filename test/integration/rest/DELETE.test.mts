import { describe, test } from 'vitest';
import { client } from './client.mts';
import { neuerGast } from './neuer-gast.mts';

const NO_CONTENT = 204;
const NOT_FOUND = 404;

describe('DELETE /gast/:id', () => {
    test('Vorhandener Gast wird geloescht', async ({ expect }) => {
        // given
        const { headers } = await client.post('/gast', neuerGast('itdel1'));
        const location = headers['location'] as string;

        // when
        const { status } = await client.delete(location);

        // then
        expect(status).toBe(NO_CONTENT);

        const danach = await client.get(location);

        expect(danach.status).toBe(NOT_FOUND);
    });

    test('Erneutes Loeschen ist idempotent', async ({ expect }) => {
        // given
        const { headers } = await client.post('/gast', neuerGast('itdel2'));
        const location = headers['location'] as string;
        await client.delete(location);

        // when: nochmal loeschen
        const { status } = await client.delete(location);

        // then
        expect(status).toBe(NO_CONTENT);
    });

    test('Ungueltige ID liefert ebenfalls 204', async ({ expect }) => {
        // when
        const { status } = await client.delete('/gast/abc');

        // then
        expect(status).toBe(NO_CONTENT);
    });
});
