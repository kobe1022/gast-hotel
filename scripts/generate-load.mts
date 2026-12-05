/**
 * Last fuer das Monitoring erzeugen: fortlaufend Gaeste anhand der ID lesen.
 * Aufruf: node scripts/generate-load.mts   (Ende mit <Strg>c)
 */

import { env } from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';

const SLEEP_IN_MILLIS = 50;
// IDs aus den Testdaten
const IDS = ['1', '20', '30', '40', '50'];
const baseURL = 'https://localhost:3000';

// selbst-signiertes Zertifikat ignorieren
// https://github.com/orgs/nodejs/discussions/44038
env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';

// GET braucht einen Token
const tokenResponse = await fetch(`${baseURL}/auth/token`, {
    method: 'QUERY',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'p' }),
});
if (!tokenResponse.ok) {
    throw new Error(`Anmeldung fehlgeschlagen: Status ${tokenResponse.status}`);
}
const { access_token } = (await tokenResponse.json()) as { access_token: string };

const options: RequestInit = {
    headers: { Accept: 'application/json', Authorization: `Bearer ${access_token}` },
};

for (let index = 0; ; index++) {
    const id = IDS[index % IDS.length];

    const response = await fetch(`${baseURL}/gast/${id}`, options); // oxlint-disable-line no-await-in-loop
    if (response.status !== 200) {
        console.error(`Fehler bei id=${id}: Status ${response.status}`);
    }

    await sleep(SLEEP_IN_MILLIS); // oxlint-disable-line no-await-in-loop
}
