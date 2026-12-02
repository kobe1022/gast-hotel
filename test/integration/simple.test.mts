import { describe, test } from 'vitest';
import { client } from './rest/client.mts';

describe('Server erreichbar', () => {
    test('GET /admin/health/liveness liefert status up', async ({ expect }) => {
        // when
        const { data, status } = await client.get('/admin/health/liveness');

        // then
        expect(status).toBe(200);
        expect(data).toStrictEqual({ status: 'up' });
    });
});
