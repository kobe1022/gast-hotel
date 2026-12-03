import { describe, test } from 'vitest';
import { client } from './client.mts';
import { gastIdVorhanden } from '../constants.mts';

const gesamtAnzahlGaeste = 3;
const mindestTreuestufe = 2;
const anzahlGaesteAbMindestTreuestufe = 2;

// oxlint-disable-next-line max-lines-per-function
describe('GET /gast', () => {
    test.concurrent('Suche ohne Parameter liefert alle Gaeste', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast');

        // then
        expect(status).toBe(200);
        expect(data.page.totalElements).toBe(gesamtAnzahlGaeste);
        expect(data.content).toHaveLength(gesamtAnzahlGaeste);
    });

    test.concurrent('Suche nach Nachname: Teilstring, case-insensitive', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast', { params: { nachname: 'nagel' } });

        // then
        expect(status).toBe(200);
        expect(data.content).toHaveLength(1);
        expect(data.content[0].id).toBe(gastIdVorhanden);
    });

    test.concurrent('Suche nach Ort: Teilstring der Adresse', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast', { params: { ort: 'Karl' } });

        // then
        expect(status).toBe(200);
        expect(data.content).toHaveLength(1);
        expect(data.content[0].adresse.ort).toBe('Karlsruhe');
    });

    test.concurrent('Suche nach Mindest-Treuestufe', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast', {
            params: { treuestufe: mindestTreuestufe },
        });

        // then
        expect(status).toBe(200);
        expect(data.content).toHaveLength(anzahlGaesteAbMindestTreuestufe);
    });

    test.concurrent('Suche ohne Treffer', async ({ expect }) => {
        // when
        const { status } = await client.get('/gast', { params: { nachname: 'Gibtsnicht' } });

        // then
        expect(status).toBe(404);
    });

    test.concurrent('Ungueltiger Suchparameter', async ({ expect }) => {
        // when
        const { status } = await client.get('/gast', { params: { gibtsnicht: 'x' } });

        // then
        expect(status).toBe(404);
    });

    test.concurrent('Ungueltiger Wert eines Suchparameters', async ({ expect }) => {
        // when
        const { status } = await client.get('/gast', { params: { treuestufe: 'abc' } });

        // then
        expect(status).toBe(404);
    });

    test.concurrent('Seite jenseits der letzten Seite', async ({ expect }) => {
        // when
        const { status } = await client.get('/gast', { params: { page: 2, size: 5 } });

        // then
        expect(status).toBe(404);
    });
});
