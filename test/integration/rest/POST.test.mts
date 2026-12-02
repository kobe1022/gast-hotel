import { describe, test } from 'vitest';
import { emailVorhanden, randomEmail, randomUsername } from '../constants.mts';
import { client } from './client.mts';

const BAD_REQUEST = 400;
const TREUESTUFE = 1;

const gueltigerGast = () => {
    return {
        vorname: 'Integrationstest',
        nachname: 'Post',
        email: randomEmail('post'),
        treuestufe: TREUESTUFE,
        hasNewsletter: true,
        username: randomUsername('itpost'),
        adresse: { plz: '76133', ort: 'Karlsruhe' },
    };
};

describe('POST /gast', () => {
    test('Neuer Gast wird angelegt', async ({ expect }) => {
        // when
        const { status, headers } = await client.post('/gast', gueltigerGast());

        // then
        expect(status).toBe(201);

        const location = headers['location'] as string;

        expect(location).toMatch(/\/gast\/\d+$/u);

        // cleanup: sonst sammeln sich bei wiederholten Laeufen Test-Gaeste an
        await client.delete(location);
    });

    test.concurrent('Doppelte E-Mail wird abgelehnt', async ({ expect }) => {
        // given
        const gast = { ...gueltigerGast(), email: emailVorhanden };

        // when
        const { status } = await client.post('/gast', gast);

        // then
        expect(status).toBe(422);
    });

    test.concurrent('Fehlender Vorname wird abgelehnt', async ({ expect }) => {
        // given
        const ohneVorname = {
            nachname: 'Post',
            email: randomEmail('post-invalid'),
            treuestufe: TREUESTUFE,
            hasNewsletter: true,
            username: randomUsername('itpostx'),
            adresse: { plz: '76133', ort: 'Karlsruhe' },
        };

        // when
        const { status } = await client.post('/gast', ohneVorname);

        // then
        expect(status).toBe(422);
    });

    test.concurrent('Ungueltiges JSON wird abgelehnt', async ({ expect }) => {
        // when
        const { status } = await client.post('/gast', '{ kaputt', {
            headers: { 'Content-Type': 'application/json' },
        });

        // then
        expect(status).toBe(BAD_REQUEST);
    });
});
