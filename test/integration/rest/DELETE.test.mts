import { describe, test } from 'vitest';
import { randomEmail, randomUsername } from '../constants.mts';
import { client } from './client.mts';

const gueltigerGast = (prefix: string) => {
    return {
        vorname: 'Integrationstest',
        nachname: 'Delete',
        email: randomEmail(prefix),
        treuestufe: 1,
        hasNewsletter: false,
        username: randomUsername(prefix),
        adresse: { plz: '76133', ort: 'Karlsruhe' },
    };
};

describe('DELETE /gast/:id', () => {
    test('Vorhandener Gast wird geloescht', async ({ expect }) => {
        // given
        const { headers } = await client.post('/gast', gueltigerGast('itdel1'));
        const location = headers['location'] as string;

        // when
        const { status } = await client.delete(location);

        // then
        expect(status).toBe(204);
    });

    test.concurrent('Erneutes Loeschen ist idempotent', async ({ expect }) => {
        // given
        const { headers } = await client.post('/gast', gueltigerGast('itdel2'));
        const location = headers['location'] as string;
        await client.delete(location);

        // when: nochmal loeschen
        const { status } = await client.delete(location);

        // then
        expect(status).toBe(204);
    });

    test.concurrent('Ungueltige ID liefert ebenfalls 204', async ({ expect }) => {
        // when
        const { status } = await client.delete('/gast/abc');

        // then
        expect(status).toBe(204);
    });
});
