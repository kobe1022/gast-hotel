import { describe, expect, test } from 'vitest';
import { app } from './app.mts';

const origin = 'https://localhost:5173';

describe('app: Header', () => {
    test('jede Antwort enthaelt die Antwortzeit', async () => {
        // when
        const response = await app.request('/admin/health/liveness');

        // then
        expect(response.headers.get('X-Response-Time')).toMatch(/^\d+ms$/u);
    });

    test('Security-Header', async () => {
        // when
        const response = await app.request('/admin/health/liveness');

        // then
        expect(response.headers.get('Strict-Transport-Security')).toContain('max-age=');
        expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    });
});

describe('app: CORS', () => {
    test('Preflight erlaubt If-Match fuer PUT', async () => {
        // when
        const response = await app.request('/gast/1000', {
            method: 'OPTIONS',
            headers: {
                Origin: origin,
                'Access-Control-Request-Method': 'PUT',
                'Access-Control-Request-Headers': 'If-Match,Content-Type',
            },
        });

        // then
        expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
        const allowed = response.headers.get('Access-Control-Allow-Headers');
        expect(allowed).toContain('If-Match');
        expect(allowed).toContain('If-None-Match');
    });

    test('ETag und Location sind fuer den Client lesbar', async () => {
        // when
        const response = await app.request('/admin/health/liveness', {
            headers: { Origin: origin },
        });

        // then
        const exposed = response.headers.get('Access-Control-Expose-Headers');
        expect(exposed).toContain('ETag');
        expect(exposed).toContain('Location');
    });
});
