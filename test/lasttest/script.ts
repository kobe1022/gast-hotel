/**
 * Lasttest mit k6 (#49): Szenario "suche" (GET /gast mit Suchparametern) und
 * "anlegen" (POST /gast). Vorher mit scripts/generate-load.mts Testdaten
 * anlegen, damit "suche" auf einer realistischen Datenmenge sucht.
 *
 * Aufruf: pnpm run k6
 * Umgebungsvariablen: BASE_URL, LOAD_USERNAME, LOAD_PASSWORD, SUCHE_VUS,
 * ANLEGEN_VUS, DAUER
 */

import { check, sleep } from 'k6';
import { scenario, vu } from 'k6/execution';
import { type Options } from 'k6/options';
import http from 'k6/http';

const baseURL = __ENV['BASE_URL'] ?? 'https://localhost:3000';
const username = __ENV['LOAD_USERNAME'] ?? 'admin';
const password = __ENV['LOAD_PASSWORD'] ?? 'p';
const sucheVus = Number(__ENV['SUCHE_VUS'] ?? '5');
const anlegenVus = Number(__ENV['ANLEGEN_VUS'] ?? '5');
const dauer = __ENV['DAUER'] ?? '30s';

const nachnamen = ['Becker', 'Fischer', 'Hoffmann', 'Koch', 'Nagel', 'Schulz', 'Wolf', 'Zimmer'];
const orte = ['Karlsruhe', 'Augsburg', 'Stuttgart', 'München', 'Berlin', 'Hamburg', 'Köln'];

const zufallAus = (liste: string[]): string => {
    const index = Math.floor(Math.random() * liste.length);
    const element = liste[index];
    if (element === undefined) {
        throw new Error('Leere Liste');
    }
    return element;
};

export const options: Options = {
    insecureSkipTLSVerify: true,
    scenarios: {
        suche: {
            executor: 'constant-vus',
            vus: sucheVus,
            duration: dauer,
            exec: 'suche',
        },
        anlegen: {
            executor: 'constant-vus',
            vus: anlegenVus,
            duration: dauer,
            exec: 'anlegen',
        },
    },
    thresholds: {
        http_req_duration: ['p(95)<500'],
        checks: ['rate>0.95'],
    },
};

export const setup = () => {
    const response = http.request(
        'QUERY',
        `${baseURL}/auth/token`,
        JSON.stringify({ username, password }),
        { headers: { 'Content-Type': 'application/json' } },
    );
    check(response, { 'Anmeldung erfolgreich': (res) => res.status === 200 });
    const body = response.json() as { access_token: string };
    return { token: body.access_token };
};

export const suche = (data: { token: string }) => {
    const headers = { Authorization: `Bearer ${data.token}` };
    const query =
        Math.random() < 0.5 ? `nachname=${zufallAus(nachnamen)}` : `ort=${zufallAus(orte)}`;

    const response = http.get(`${baseURL}/gast?${query}`, { headers });
    check(response, {
        'Suche: Status 200 oder 404': (res) => res.status === 200 || res.status === 404,
    });
    sleep(1);
};

export const anlegen = (data: { token: string }) => {
    const headers = {
        Authorization: `Bearer ${data.token}`,
        'Content-Type': 'application/json',
    };
    const eindeutig = `${vu.idInTest}-${scenario.iterationInTest}-${Date.now()}`;
    const gast = {
        vorname: 'Lasttest',
        nachname: zufallAus(nachnamen),
        email: `lasttest.${eindeutig}@example.com`,
        treuestufe: 1,
        hasNewsletter: false,
        geburtsdatum: '1990-01-31',
        username: `last${eindeutig}`.slice(0, 20),
        adresse: { plz: '76133', ort: zufallAus(orte) },
        buchungen: [],
    };

    const response = http.post(`${baseURL}/gast`, JSON.stringify(gast), { headers });
    check(response, { 'Anlegen: Status 201': (res) => res.status === 201 });
    sleep(1);
};
