/**
 * Lasttest mit k6. Aufruf: pnpm run k6
 * Der Appserver muss mit NODE_ENV=development laufen, weil zu Beginn die DB neu
 * geladen wird.
 */

import { type Options } from 'k6/options';
// @ts-expect-error https://github.com/grafana/k6-jslib-testing
import { expect } from 'https://jslib.k6.io/k6-testing/0.6.1/index.js';
import http from 'k6/http';
import { sleep } from 'k6';

const baseUrl = 'https://localhost:3000';
const restUrl = `${baseUrl}/gast`;
const graphqlUrl = `${baseUrl}/graphql`;
const tokenUrl = `${baseUrl}/auth/token`;
const dbPopulateUrl = `${baseUrl}/dev/db_populate`;

// Testdaten aus extras/compose/postgres/init/gast/csv
const ids = [1, 20, 30, 40, 50, 60, 70];
const nachnamen = ['ecke', 'isch', 'agne', 'off'];
const nachnamenNichtVorhanden = ['qqq', 'xxx', 'yyy', 'zzz'];
const emails = ['admin@acme.com', 'lena.becker@acme.de', 'jonas.becker@acme.edu'];
const orte = ['Augsburg', 'Aalen', 'Dortmund', 'Essen'];
const neuerGast = {
    vorname: 'Lasttest',
    nachname: 'Neumann',
    email: 'TBD',
    treuestufe: 1,
    hasNewsletter: false,
    geburtsdatum: '1990-01-31',
    username: 'TBD',
    adresse: { plz: '76133', ort: 'Karlsruhe' },
    buchungen: [
        {
            betrag: 111.11,
            waehrung: 'EUR',
            zimmerkategorie: 'DOPPELZIMMER',
            verpflegung: 'FRUEHSTUECK',
            zahlungsart: 'KREDITKARTE',
            anreise: '2027-03-01',
            abreise: '2027-03-04',
            anzahlGaeste: 2,
        },
    ],
};

const tlsDir = '../../src/config/tls';
const cert = open(`${tlsDir}/certificate.crt`);
const key = open(`${tlsDir}/key.pem`);

const getToken = () => {
    const body = { username: 'admin', password: 'p' };
    const response = http.request<'text'>('QUERY', tokenUrl, JSON.stringify(body));
    if (response.status !== 200) {
        throw new Error(`getToken: status=${response.status}, body=${response.body}`);
    }
    return JSON.parse(response.body).access_token as string;
};

const zufall = <T>(liste: T[]) => liste[Math.floor(Math.random() * liste.length)] as T;

type Daten = { token: string };

// https://grafana.com/docs/k6/latest/using-k6/test-lifecycle
export function setup(): Daten {
    const token = getToken();
    const headers = { Authorization: `Bearer ${token}` };
    const response = http.post(dbPopulateUrl, null, { headers });
    if (response.status !== 200) {
        throw new Error(`setup fuer db_populate: status=${response.status}`);
    }
    console.log('DB neu geladen');
    return { token };
}

const rampUpDuration = '5s';
const steadyDuration = '22s';
const rampDownDuration = '3s';

export const options: Options = {
    batchPerHost: 50,

    scenarios: {
        get_id: {
            exec: 'getById',
            executor: 'ramping-vus',
            stages: [
                { target: 2, duration: rampUpDuration },
                { target: 2, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_id_not_modified: {
            exec: 'getByIdNotModified',
            executor: 'ramping-vus',
            stages: [
                { target: 5, duration: rampUpDuration },
                { target: 5, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_nachname: {
            exec: 'getByNachname',
            executor: 'ramping-vus',
            stages: [
                { target: 20, duration: rampUpDuration },
                { target: 20, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_email: {
            exec: 'getByEmail',
            executor: 'ramping-vus',
            stages: [
                { target: 10, duration: rampUpDuration },
                { target: 10, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        get_ort: {
            exec: 'getByOrt',
            executor: 'ramping-vus',
            stages: [
                { target: 15, duration: rampUpDuration },
                { target: 15, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        post_gast: {
            exec: 'postGast',
            executor: 'ramping-vus',
            stages: [
                { target: 3, duration: rampUpDuration },
                { target: 3, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        query_gast: {
            exec: 'queryGast',
            executor: 'ramping-vus',
            stages: [
                { target: 3, duration: rampUpDuration },
                { target: 3, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        query_gaeste: {
            exec: 'queryGaeste',
            executor: 'ramping-vus',
            stages: [
                { target: 5, duration: rampUpDuration },
                { target: 5, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
        query_gaeste_nicht_vorhanden: {
            exec: 'queryGaesteNichtVorhanden',
            executor: 'ramping-vus',
            stages: [
                { target: 2, duration: rampUpDuration },
                { target: 2, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },

        // Scenarios mit 404 NOT_FOUND -> http_req_failed
        get_nachname_nicht_vorhanden: {
            exec: 'getByNachnameNichtVorhanden',
            executor: 'ramping-vus',
            stages: [
                { target: 3, duration: rampUpDuration },
                { target: 3, duration: steadyDuration },
                { target: 0, duration: rampDownDuration },
            ],
        },
    },

    // https://grafana.com/docs/k6/latest/using-k6/protocols/ssl-tls/ssl-tls-client-certificates
    tlsAuth: [{ cert, key }],
    tlsVersion: http.TLS_1_3,
    insecureSkipTLSVerify: true,
};

const mitToken = ({ token }: Daten) => {
    return { headers: { Authorization: `Bearer ${token}` } };
};

// GET /gast/<id>
export function getById(daten: Daten) {
    const response = http.get(`${restUrl}/${zufall(ids)}`, mitToken(daten));

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1); // Denkzeit simulieren
}

// GET /gast/<id> mit If-None-Match
export function getByIdNotModified({ token }: Daten) {
    const headers = { Authorization: `Bearer ${token}`, 'If-None-Match': '"0"' };
    const response = http.get(`${restUrl}/${zufall(ids)}`, { headers });

    expect(response.status).toBe(304);
    sleep(1);
}

const suche = (query: string, daten: Daten) => {
    const response = http.get(`${restUrl}?${query}`, mitToken(daten));

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
};

// GET /gast?nachname=<value>
export function getByNachname(daten: Daten) {
    suche(`nachname=${zufall(nachnamen)}`, daten);
}

// GET /gast?email=<value>
export function getByEmail(daten: Daten) {
    suche(`email=${zufall(emails)}`, daten);
}

// GET /gast?ort=<value>
export function getByOrt(daten: Daten) {
    suche(`ort=${zufall(orte)}`, daten);
}

// 404 GET /gast?nachname=<value>
export function getByNachnameNichtVorhanden(daten: Daten) {
    const response = http.get(
        `${restUrl}?nachname=${zufall(nachnamenNichtVorhanden)}`,
        mitToken(daten),
    );

    expect(response.status).toBe(404);
    sleep(1);
}

// POST /gast
export function postGast() {
    const eindeutig = `${__VU}-${__ITER}-${Date.now()}`;
    const gast = {
        ...neuerGast,
        email: `k6.${eindeutig}@example.com`,
        username: `k6${__VU}i${__ITER}t${Date.now().toString(36)}`.slice(0, 20),
    };
    const headers = {
        Authorization: `Bearer ${getToken()}`,
        'Content-Type': 'application/json',
    };
    const response = http.post(restUrl, JSON.stringify(gast), { headers });

    expect(response.status).toBe(201);
    expect(response.headers['Location']).toContain(restUrl);
    sleep(1);
}

const graphql = (query: string, { token }: Daten) => {
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const response = http.post(graphqlUrl, JSON.stringify({ query }), { headers });

    expect(response.status).toBe(200);
    expect(response.headers['Content-Type']).toContain('application/json');
    sleep(1);
};

// POST /graphql query "gast"
export function queryGast(daten: Daten) {
    graphql(`{ gast(id: "${zufall(ids)}") { version nachname email adresse { ort } } }`, daten);
}

// POST /graphql query "gaeste"
export function queryGaeste(daten: Daten) {
    graphql(`{ gaeste(input: { nachname: "${zufall(nachnamen)}" }) { nachname email } }`, daten);
}

// POST /graphql query "gaeste" ohne Treffer
export function queryGaesteNichtVorhanden(daten: Daten) {
    graphql('{ gaeste(input: { nachname: "NICHT_VORHANDEN" }) { email } }', daten);
}
