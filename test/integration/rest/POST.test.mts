import { authHeaders, getToken } from './token.mts';
import { beforeAll, describe, test } from 'vitest';
import { type AxiosHeaders } from 'axios';
import { Buffer } from 'node:buffer';
import { client } from './client.mts';
import { emailVorhanden } from '../constants.mts';
import { neuerGast } from './neuer-gast.mts';

const OK = 200;
const CREATED = 201;
const BAD_REQUEST = 400;
const UNPROCESSABLE_CONTENT = 422;
const ANZAHL_GLEICHZEITIG = 5;

// oxlint-disable-next-line max-lines-per-function
describe('POST /gast', () => {
    let token: string;
    let headers: AxiosHeaders;

    beforeAll(async () => {
        token = await getToken('admin', 'p');
        headers = authHeaders(token);
    });

    test('Neuer Gast wird angelegt und ist abrufbar', async ({ expect }) => {
        // given
        const gast = neuerGast('itpost');

        // when
        const antwort = await client.post('/gast', gast, { headers });

        // then
        expect(antwort.status).toBe(CREATED);

        const location = antwort.headers['location'] as string;

        expect(location).toMatch(/\/gast\/\d+$/u);

        const danach = await client.get(location, { headers });

        expect(danach.status).toBe(OK);
        expect(danach.data.email).toBe(gast.email);
        expect(danach.data.buchungen).toHaveLength(1);

        // cleanup: sonst sammeln sich Test-Gaeste an
        await client.delete(location, { headers });
    });

    test('Doppelte E-Mail wird abgelehnt', async ({ expect }) => {
        // given
        const gast = { ...neuerGast('itpost'), email: emailVorhanden };

        // when
        const { status } = await client.post('/gast', gast, { headers });

        // then
        expect(status).toBe(UNPROCESSABLE_CONTENT);
    });

    test('Gleiche E-Mail gleichzeitig: nur ein Gast entsteht', async ({ expect }) => {
        // given
        const gast = neuerGast('itrace');

        // when
        const responses = await Promise.all(
            Array.from(
                { length: ANZAHL_GLEICHZEITIG },
                async () => await client.post('/gast', gast, { headers }),
            ),
        );

        // then
        const angelegt = responses.filter(({ status }) => status === CREATED);
        const abgelehnt = responses.filter(({ status }) => status === UNPROCESSABLE_CONTENT);

        expect(angelegt).toHaveLength(1);
        expect(abgelehnt).toHaveLength(ANZAHL_GLEICHZEITIG - 1);

        await client.delete(angelegt[0]?.headers['location'] as string, { headers });
    });

    test('Fehlender Vorname wird abgelehnt', async ({ expect }) => {
        // given
        const { vorname, ...ohneVorname } = neuerGast('itpostx');

        // when
        const { status, data } = await client.post('/gast', ohneVorname, { headers });

        // then
        expect(vorname).toBeDefined();
        expect(status).toBe(UNPROCESSABLE_CONTENT);

        const { detail } = data as { detail: { path: string[] }[] };

        expect(detail.map((issue) => issue.path[0])).toStrictEqual(['vorname']);
    });

    test('Ungueltiges JSON wird abgelehnt', async ({ expect }) => {
        // when
        // als Buffer, sonst wandelt axios den Text in gueltiges JSON um
        const { status } = await client.post('/gast', Buffer.from('{ kaputt'), {
            headers: authHeaders(token).set('Content-Type', 'application/json'),
        });

        // then
        expect(status).toBe(BAD_REQUEST);
    });

    test.concurrent('Neuer Gast ohne Token', async ({ expect }) => {
        // when
        const { status } = await client.post('/gast', neuerGast('itpost'));

        // then
        expect(status).toBe(401);
    });

    test.concurrent('Neuer Gast mit falschem Token', async ({ expect }) => {
        // when
        const { status } = await client.post('/gast', neuerGast('itpost'), {
            headers: authHeaders('FALSCHER_TOKEN'),
        });

        // then
        expect(status).toBe(401);
    });

    test('Neuer Gast mit der Rolle gast ist verboten', async ({ expect }) => {
        // given
        const headersGast = authHeaders(await getToken('lbecker', 'p'));

        // when
        const { status } = await client.post('/gast', neuerGast('itpost'), {
            headers: headersGast,
        });

        // then
        expect(status).toBe(403);
    });
});
