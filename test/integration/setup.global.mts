import { authHeaders, getToken } from './rest/token.mts';
import { client } from './rest/client.mts';
import { setTimeout as sleep } from 'node:timers/promises';
import { startMockKeycloak } from './mock-keycloak.mts';

const timeoutMillis = 30_000;
const intervalMillis = 500;

let mockKeycloak: Awaited<ReturnType<typeof startMockKeycloak>> | undefined;

const reload = async () => {
    const headers = authHeaders(await getToken('admin', 'p'));
    const { status } = await client.post('/dev/db_populate', undefined, { headers });
    if (status !== 200) {
        throw new Error(`Die Testdaten wurden nicht neu geladen: Status ${status}`);
    }
};

/**
 * Startet den Mock-Keycloak (#43), wartet, bis der Server erreichbar ist, und
 * lädt dann die Testdaten neu, damit jeder Lauf mit demselben Stand beginnt.
 * Dazu muss der Server mit NODE_ENV=development und `db.populate = true`
 * laufen.
 */
export const setup = async () => {
    mockKeycloak = await startMockKeycloak();

    const deadline = Date.now() + timeoutMillis;
    while (Date.now() < deadline) {
        try {
            // oxlint-disable-next-line no-await-in-loop
            const { status } = await client.get('/admin/health/readiness');
            if (status === 200) {
                // oxlint-disable-next-line no-await-in-loop
                await reload();
                return;
            }
        } catch (err) {
            // Server noch nicht erreichbar, erneut versuchen
            if (Date.now() + intervalMillis >= deadline) {
                throw err;
            }
        }
        // oxlint-disable-next-line no-await-in-loop
        await sleep(intervalMillis);
    }
    throw new Error(
        `Server unter ${client.defaults.baseURL ?? ''} nicht erreichbar. Vorher "pnpm start" bzw. "pnpm run dev" ausfuehren.`,
    );
};

export const teardown = async () => {
    await mockKeycloak?.close();
};
