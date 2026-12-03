import { describe, test } from 'vitest';
import { client } from './client.mts';

const gesamtAnzahlGaeste = 7;
const seitengroesse = 5;
const idFischer = 50;
const mindestTreuestufe = 2;
const anzahlGaesteAbMindestTreuestufe = 6;

// oxlint-disable-next-line max-lines-per-function
describe('GET /gast', () => {
    test.concurrent('Suche ohne Parameter liefert alle Gaeste', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast');

        // then
        expect(status).toBe(200);
        expect(data.page.totalElements).toBe(gesamtAnzahlGaeste);
        expect(data.content).toHaveLength(seitengroesse);
    });

    test.concurrent('Suche nach Nachname: Teilstring, case-insensitive', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast', { params: { nachname: 'fischer' } });

        // then
        expect(status).toBe(200);
        expect(data.content).toHaveLength(1);
        expect(data.content[0].id).toBe(idFischer);
    });

    test.concurrent('Suche nach Ort: Teilstring der Adresse', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast', { params: { ort: 'Augs' } });

        // then
        expect(status).toBe(200);
        expect(data.content).toHaveLength(1);
        expect(data.content[0].adresse.ort).toBe('Augsburg');
    });

    test.concurrent('Suche nach Mindest-Treuestufe', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/gast', {
            params: { treuestufe: mindestTreuestufe },
        });

        // then
        expect(status).toBe(200);
        expect(data.page.totalElements).toBe(anzahlGaesteAbMindestTreuestufe);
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
        const { status } = await client.get('/gast', { params: { page: 3, size: 5 } });

        // then
        expect(status).toBe(404);
    });
});
