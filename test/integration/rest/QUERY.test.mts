import { authHeaders, getToken } from './token.mts';
import { beforeAll, describe, test } from 'vitest';
import { type AxiosHeaders } from 'axios';
import { client } from './client.mts';
import { emailVorhanden } from '../constants.mts';

const SEITENGROESSE = 2;

describe('QUERY /gast', () => {
    let headers: AxiosHeaders;

    beforeAll(async () => {
        headers = authHeaders(await getToken('admin', 'p'));
    });

    const suche = async (data: unknown, mitHeaders?: AxiosHeaders) =>
        await client.request({
            method: 'query',
            url: '/gast',
            data,
            headers: mitHeaders ?? headers,
        });

    test('Suche mit E-Mail', async ({ expect }) => {
        // when
        const { status, data } = await suche({ email: emailVorhanden });

        // then
        expect(status).toBe(200);
        expect(data.content).toHaveLength(1);
        expect(data.content[0].email).toBe(emailVorhanden);
    });

    test('Suche mit Zahl und Seitengroesse', async ({ expect }) => {
        // when
        const { status, data } = await suche({ treuestufe: 2, size: SEITENGROESSE });

        // then
        expect(status).toBe(200);
        expect(data.content).toHaveLength(SEITENGROESSE);
        expect(data.page.size).toBe(SEITENGROESSE);
    });

    test.for([
        { name: 'ohne Treffer', body: { nachname: 'Gibtsnicht' }, erwartet: 404 },
        { name: 'mit unbekanntem Parameter', body: { gibtsnicht: 'x' }, erwartet: 404 },
        { name: 'mit Array als Body', body: [], erwartet: 400 },
        { name: 'mit Objekt als Wert', body: { ort: { teil: 1 } }, erwartet: 400 },
    ])('Suche $name', async ({ body, erwartet }, { expect }) => {
        // when
        const { status } = await suche(body);

        // then
        expect(status).toBe(erwartet);
    });

    test('Suche ohne Token', async ({ expect }) => {
        // when
        const { status } = await client.request({ method: 'query', url: '/gast', data: {} });

        // then
        expect(status).toBe(401);
    });
});
