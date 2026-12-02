import { EmailExistsError, NotFoundError, VersionOutdatedError } from './gast/service/errors.mts';
import { describe, expect, test } from 'vitest';
import { BadRequestError } from './gast/router/errors.mts';
import { app } from './app.mts';
import { z } from 'zod';

// Routen, die nur fuer diesen Test registriert werden und Fehler werfen
app.get('/test-fehler/not-found', () => {
    throw new NotFoundError('Kein Gast mit ID 1');
});
app.get('/test-fehler/bad-request', () => {
    throw new BadRequestError('Ungueltiges JSON');
});
app.get('/test-fehler/zod', (c) => {
    z.object({ email: z.email() }).parse({ email: 'keine-email' });
    return c.text('ok');
});
app.get('/test-fehler/email', () => {
    throw new EmailExistsError('a@b.de');
});
app.get('/test-fehler/version', () => {
    throw new VersionOutdatedError(0);
});
app.get('/test-fehler/intern', () => {
    throw new Error('geheim');
});

const PROBLEM_JSON = 'application/problem+json';
const BAD_REQUEST = 400;
const NOT_FOUND = 404;
const PRECONDITION_FAILED = 412;
const UNPROCESSABLE_CONTENT = 422;
const INTERNAL_SERVER_ERROR = 500;

describe('app: Error Handler mit Problem Details', () => {
    test.each([
        ['/test-fehler/not-found', NOT_FOUND, 'Not Found'],
        ['/test-fehler/bad-request', BAD_REQUEST, 'Bad Request'],
        ['/test-fehler/zod', UNPROCESSABLE_CONTENT, 'Unprocessable Content'],
        ['/test-fehler/email', UNPROCESSABLE_CONTENT, 'Unprocessable Content'],
        ['/test-fehler/version', PRECONDITION_FAILED, 'Precondition Failed'],
        ['/test-fehler/intern', INTERNAL_SERVER_ERROR, 'Internal Server Error'],
        ['/gibt-es-nicht', NOT_FOUND, 'Not Found'],
    ])('%s liefert %d', async (pfad, statusCode, title) => {
        // when
        const response = await app.request(pfad);

        // then
        expect(response.status).toBe(statusCode);
        expect(response.headers.get('Content-Type')).toBe(PROBLEM_JSON);
        const body = await response.json();
        expect(body).toMatchObject({ statusCode, title });
        expect(body).toHaveProperty('detail');
    });

    test('Zod-Fehler enthalten die Liste der Fehler', async () => {
        // when
        const response = await app.request('/test-fehler/zod');

        // then
        const { detail } = (await response.json()) as { detail: { path: string[] }[] };
        expect(detail).toHaveLength(1);
        expect(detail[0]?.path).toStrictEqual(['email']);
    });

    test('interne Fehler verraten keine Details', async () => {
        // when
        const response = await app.request('/test-fehler/intern');

        // then
        expect(JSON.stringify(await response.json())).not.toContain('geheim');
    });
});
