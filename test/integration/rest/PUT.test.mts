import { authHeaders, getToken } from './token.mts';
import { beforeAll, describe, test } from 'vitest';
import { emailVorhanden, gastIdNichtVorhanden, randomEmail } from '../constants.mts';
import { type AxiosHeaders } from 'axios';
import { client } from './client.mts';
import { neuerGast } from './neuer-gast.mts';

const email = randomEmail('put');

let location: string;
let token: string;
let headers: AxiosHeaders;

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
        token = await getToken('admin', 'p');
        headers = authHeaders(token);
        const antwort = await client.post('/gast', { ...neuerGast('itput'), email }, { headers });
        location = antwort.headers['location'] as string;
    });

    const ifMatch = (version: string) => {
        return { headers: authHeaders(token).set('If-Match', version) };
    };

    test('Erfolgreiches Aendern mit korrektem If-Match', async ({ expect }) => {
        // when
        const antwort = await client.put(location, gastDaten('Geaendert'), ifMatch('"0"'));

        // then
        expect(antwort.status).toBe(204);
        expect(antwort.headers['etag']).toBe('"1"');
    });

    test('Fehlendes If-Match liefert 428', async ({ expect }) => {
        // when
        const { status } = await client.put(location, gastDaten('Geaendert'), { headers });

        // then
        expect(status).toBe(428);
    });

    test('Veraltete Versionsnummer liefert 412', async ({ expect }) => {
        // when: Version "0" ist nach dem ersten Aendern veraltet (aktuell "1")
        const { status } = await client.put(location, gastDaten('Geaendert'), ifMatch('"0"'));

        // then
        expect(status).toBe(412);
    });

    test('Ungueltiges Versionsformat liefert 412', async ({ expect }) => {
        // when
        const { status } = await client.put(location, gastDaten('Geaendert'), ifMatch('abc'));

        // then
        expect(status).toBe(412);
    });

    test('Doppelte E-Mail wird abgelehnt', async ({ expect }) => {
        // given: aktuelle Version ist nach dem ersten Aendern "1"
        const gast = { ...gastDaten('Geaendert'), email: emailVorhanden };

        // when
        const { status } = await client.put(location, gast, ifMatch('"1"'));

        // then
        expect(status).toBe(422);
    });

    test('Ungueltige Daten liefern 422', async ({ expect }) => {
        // when
        const { status } = await client.put(
            location,
            { ...gastDaten('Geaendert'), treuestufe: 99 },
            ifMatch('"1"'),
        );

        // then
        expect(status).toBe(422);
    });

    test('Unbekannte ID liefert 404', async ({ expect }) => {
        // when
        const { status } = await client.put(
            `/gast/${gastIdNichtVorhanden}`,
            gastDaten('Neu'),
            ifMatch('"0"'),
        );

        // then
        expect(status).toBe(404);
    });

    test('Aendern ohne Token', async ({ expect }) => {
        // when
        const { status } = await client.put(location, gastDaten('Neu'));

        // then
        expect(status).toBe(401);
    });

    test('Aendern mit falschem Token', async ({ expect }) => {
        // when
        const { status } = await client.put(location, gastDaten('Neu'), {
            headers: authHeaders('FALSCHER_TOKEN'),
        });

        // then
        expect(status).toBe(401);
    });

    test('Aendern mit der Rolle gast ist verboten', async ({ expect }) => {
        // given
        const headersGast = authHeaders(await getToken('lbecker', 'p'));

        // when
        const { status } = await client.put(location, gastDaten('Neu'), { headers: headersGast });

        // then
        expect(status).toBe(403);
    });

    // kein afterAll erlaubt (siehe oxlint.config.mts): Aufraeumen als letzter Test
    test('Aufraeumen: Testgast wieder loeschen', async ({ expect }) => {
        // when
        const { status } = await client.delete(location, { headers });

        // then
        expect(status).toBe(204);
    });
});
