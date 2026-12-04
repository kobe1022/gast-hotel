/**
 * Erzeugt viele Gaeste per REST-Schnittstelle, damit das "Suche"-Szenario im
 * Lasttest (test/lasttest/script.ts) auf einer realistischen Datenmenge
 * sucht statt auf den paar Gaesten aus den Seed-CSVs (#49).
 *
 * Aufruf: node scripts/generate-load.mts [Anzahl]
 * Umgebungsvariablen: BASE_URL, LOAD_USERNAME, LOAD_PASSWORD
 * @packageDocumentation
 */

import { randomInt, randomUUID } from 'node:crypto';
import process from 'node:process';

process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';

const STANDARD_ANZAHL = 500;
const GLEICHZEITIG = 5;
const OK = 200;
const CREATED = 201;

const baseURL = process.env['BASE_URL'] ?? 'https://localhost:3000';
const username = process.env['LOAD_USERNAME'] ?? 'admin';
const password = process.env['LOAD_PASSWORD'] ?? 'p';
const anzahl = Number.parseInt(process.argv[2] ?? '', 10) || STANDARD_ANZAHL;

const vornamen = ['Anna', 'Ben', 'Clara', 'David', 'Emma', 'Felix', 'Greta', 'Hannes'];
const nachnamen = ['Becker', 'Fischer', 'Hoffmann', 'Koch', 'Nagel', 'Schulz', 'Wolf', 'Zimmer'];
const orte = ['Karlsruhe', 'Augsburg', 'Stuttgart', 'München', 'Berlin', 'Hamburg', 'Köln'];

const zufallAus = <T,>(liste: readonly T[]): T => {
    const element = liste[randomInt(liste.length)];
    if (element === undefined) {
        throw new Error('Leere Liste');
    }
    return element;
};

const USERNAME_LAENGE = 8;
const MAX_TREUESTUFE_EXKLUSIV = 6;
const MIN_TREUESTUFE = 1;
const MUENZWURF = 2;

const neuerGast = () => {
    const vorname = zufallAus(vornamen);
    const nachname = zufallAus(nachnamen);
    return {
        vorname,
        nachname,
        email: `${vorname}.${nachname}.${randomUUID()}@example.com`.toLowerCase(),
        treuestufe: randomInt(MIN_TREUESTUFE, MAX_TREUESTUFE_EXKLUSIV),
        hasNewsletter: randomInt(MUENZWURF) === 1,
        geburtsdatum: '1990-01-31',
        username: `last${randomUUID().slice(0, USERNAME_LAENGE)}`,
        adresse: { plz: '76133', ort: zufallAus(orte) },
        buchungen: [],
    };
};

const login = async (): Promise<string> => {
    const response = await fetch(`${baseURL}/auth/token`, {
        method: 'QUERY',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
    });
    if (response.status !== OK) {
        throw new Error(`Anmeldung fehlgeschlagen: Status ${response.status}`);
    }
    const { access_token: accessToken } = (await response.json()) as { access_token: string };
    return accessToken;
};

const anlegen = async (accessToken: string): Promise<boolean> => {
    const response = await fetch(`${baseURL}/gast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify(neuerGast()),
    });
    return response.status === CREATED;
};

const main = async () => {
    console.log(`Anmeldung bei ${baseURL} als ${username} ...`);
    const accessToken = await login();

    console.log(`Lege ${anzahl} Gaeste an ...`);
    let erfolgreich = 0;
    for (let start = 0; start < anzahl; start += GLEICHZEITIG) {
        const stapelGroesse = Math.min(GLEICHZEITIG, anzahl - start);
        // oxlint-disable-next-line no-await-in-loop
        const ergebnisse = await Promise.all(
            Array.from({ length: stapelGroesse }, async () => await anlegen(accessToken)),
        );
        erfolgreich += ergebnisse.filter(Boolean).length;
        console.log(`${start + stapelGroesse}/${anzahl} angefragt, ${erfolgreich} angelegt`);
    }
    console.log(`Fertig: ${erfolgreich} von ${anzahl} Gaesten angelegt.`);
};

await main();
