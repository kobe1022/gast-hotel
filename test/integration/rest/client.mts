import { adminCredentials } from '../mock-keycloak.mts';
import axios from 'axios';
import { baseURL } from '../constants.mts';
import https from 'node:https';

const OK = 200;

// Selbst-signiertes Zertifikat (siehe ReadMe.md): TLS-Pruefung fuer den Testclient
// abschalten. Der Server erlaubt zusaetzlich zu HTTP/2 auch HTTP/1.1 (allowHTTP1 in
// src/index.mts), deshalb reicht axios ohne eigene HTTP/2-Konfiguration.
export const client = axios.create({
    baseURL,
    httpsAgent: new https.Agent({ rejectUnauthorized: false }),
    // 404 usw. nicht als Exception werfen, sondern als normale Response behandeln
    validateStatus: () => true,
});

// Token fuer /gast erst bei der ersten Anfrage anfordern (#43): setup.global.mts
// importiert diese Datei bereits, bevor Server und Mock-Keycloak laufen, ein
// Login beim Import wuerde also fehlschlagen. auth-router.mts registriert den
// Login mit der HTTP-Methode QUERY, nicht POST.
let tokenPromise: Promise<string> | undefined;

const holeToken = async (): Promise<string> => {
    tokenPromise ??= (async () => {
        const { data, status } = await client.request({
            method: 'query',
            url: '/auth/token',
            data: adminCredentials,
        });
        if (status !== OK) {
            throw new Error(`Anmeldung fuer Integrationstests fehlgeschlagen: Status ${status}`);
        }
        return (data as { access_token: string }).access_token;
    })();
    try {
        return await tokenPromise;
    } catch (err) {
        tokenPromise = undefined;
        throw err;
    }
};

// Der Location-Header aus POST/PUT ist eine absolute URL, kein reiner Pfad:
// erst in eine URL aufloesen, dann nur den Pfad pruefen.
const istGastPfad = (url: string, configBaseURL?: string): boolean =>
    new URL(url, configBaseURL).pathname.startsWith('/gast');

client.interceptors.request.use(async (config) => {
    if (config.url !== undefined && istGastPfad(config.url, config.baseURL)) {
        config.headers.set('Authorization', `Bearer ${await holeToken()}`);
    }
    return config;
});
