import { client } from './rest/client.mts';
import { setTimeout as sleep } from 'node:timers/promises';

const timeoutMillis = 10_000;
const intervalMillis = 500;

/**
 * Wartet, bis der Server erreichbar ist, bevor die Integrationstests laufen.
 * Die DB wird vom Server selbst beim Start aus den CSV-Dateien neu geladen
 * (siehe populate() in src/config/dev/db-populate.mts), ein eigener
 * Reload-Aufruf ist hier nicht noetig.
 */
export const setup = async () => {
    const deadline = Date.now() + timeoutMillis;
    while (Date.now() < deadline) {
        try {
            // oxlint-disable-next-line no-await-in-loop
            const { status } = await client.get('/admin/health/readiness');
            if (status === 200) {
                return;
            }
        } catch {
            // Server noch nicht erreichbar, erneut versuchen
        }
        // oxlint-disable-next-line no-await-in-loop
        await sleep(intervalMillis);
    }
    throw new Error(
        `Server unter ${client.defaults.baseURL ?? ''} nicht erreichbar. Vorher "pnpm start" bzw. "pnpm run dev" ausfuehren.`,
    );
};
