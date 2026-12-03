import { beforeAll, describe, test } from 'vitest';
import { emailVorhanden, gastIdNichtVorhanden, randomEmail } from '../constants.mts';
import { client } from './client.mts';
import { neuerGast } from './neuer-gast.mts';

const email = randomEmail('put');

let location: string;

const gastDaten = (vorname: string) => {
    return {
        vorname,
        nachname: 'Put',
        email,
        treuestufe: 1,
        hasNewsletter: true,
        geburtsdatum: '1990-01-31',
    };
};

// Tests bauen aufeinander auf (Versionsnummer), deshalb nicht "concurrent"
// oxlint-disable-next-line max-lines-per-function
describe('PUT /gast/:id', () => {
    beforeAll(async () => {
        const { headers } = await client.post('/gast', { ...neuerGast('itput'), email });
        location = headers['location'] as string;
    });

    test('Erfolgreiches Aendern mit korrektem If-Match', async ({ expect }) => {
        // when
        const { status, headers } = await client.put(location, gastDaten('Geaendert'), {
            headers: { 'If-Match': '"0"' },
        });

        // then
        expect(status).toBe(204);
        expect(headers['etag']).toBe('"1"');
    });

    test('Fehlendes If-Match liefert 428', async ({ expect }) => {
        // when
        const { status } = await client.put(location, gastDaten('Geaendert'));

        // then
        expect(status).toBe(428);
    });

    test('Veraltete Versionsnummer liefert 412', async ({ expect }) => {
        // when: Version "0" ist nach dem ersten Aendern veraltet (aktuell "1")
        const { status } = await client.put(location, gastDaten('Geaendert'), {
            headers: { 'If-Match': '"0"' },
        });

        // then
        expect(status).toBe(412);
    });

    test('Ungueltiges Versionsformat liefert 412', async ({ expect }) => {
        // when
        const { status } = await client.put(location, gastDaten('Geaendert'), {
            headers: { 'If-Match': 'abc' },
        });

        // then
        expect(status).toBe(412);
    });

    test('Doppelte E-Mail wird abgelehnt', async ({ expect }) => {
        // given: aktuelle Version ist nach dem ersten Aendern "1"
        const gast = { ...gastDaten('Geaendert'), email: emailVorhanden };

        // when
        const { status } = await client.put(location, gast, {
            headers: { 'If-Match': '"1"' },
        });

        // then
        expect(status).toBe(422);
    });

    test('Ungueltige Daten liefern 422', async ({ expect }) => {
        // when
        const { status } = await client.put(
            location,
            { ...gastDaten('Geaendert'), treuestufe: 99 },
            { headers: { 'If-Match': '"1"' } },
        );

        // then
        expect(status).toBe(422);
    });

    test('Unbekannte ID liefert 404', async ({ expect }) => {
        // when
        const { status } = await client.put(`/gast/${gastIdNichtVorhanden}`, gastDaten('Neu'), {
            headers: { 'If-Match': '"0"' },
        });

        // then
        expect(status).toBe(404);
    });

    // kein afterAll erlaubt (siehe oxlint.config.mts): Aufraeumen als letzter Test
    test('Aufraeumen: Testgast wieder loeschen', async ({ expect }) => {
        // when
        const { status } = await client.delete(location);

        // then
        expect(status).toBe(204);
    });
});
