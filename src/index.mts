import { app } from './app.mts';
import { banner } from './logger/banner.mts';
import { createSecureServer } from 'node:http2';
import { disconnectDB } from './config/db.mts';
import { getConfig } from './config/config.mts';
import { getLogger } from './logger/logger.mts';
import { populate } from './config/dev/db-populate.mts';
import process from 'node:process';
import { readFile } from 'node:fs/promises';
import { serve } from '@hono/node-server';

const logger = getLogger('server');

// "Top-level await"
const config = await getConfig();

// Destructuring
const { allowHTTP1, certFile, keyFile, nodeEnv, port } = config.server;

if (nodeEnv === 'development' || nodeEnv === 'test') {
    // selbst-signiertes Zertifikat: Umgebungsvariable NODE_TLS_REJECT_UNAUTHORIZED setzen
    process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
}

// nur aktiv, wenn config.db.populate (config.toml) gesetzt ist
await populate();

// app.fetch ist ist eine Funktion passend zur Signatur von fetch von @hono/node-server (s.u.):
// (request: Request) => Response | Promise<Response>
// Innerhalb von Hono erfolgt dann das Dispatching zu einer Route fuer GET, POST, usw.
const { fetch } = app;

// fetch: Request-Handler fuer den Node-Server mit Signatur gemaess Fetch-API von ES2015
// d.h. eine Funktion, die einen Request empfaengt und einen Response produziert:
// async function handler(req: Request): Promise<Response> { ... }
// https://hono.dev/docs/getting-started/nodejs#http2
// curl -v -k --http2 --tlsv1.3 -H 'Accept: application/json' https://localhost:3000/admin/health/liveness

// public/private keys und Zertifikat fuer TLS
const key = await readFile(keyFile, { encoding: 'utf8' });
const cert = await readFile(certFile, { encoding: 'utf8' });

serve(
    {
        // Shorthand Property
        fetch,
        port,
        createServer: createSecureServer,
        serverOptions: {
            key,
            cert,
            minVersion: 'TLSv1.3',
            maxVersion: 'TLSv1.3',
            // Bruno und Angular HttpClient kann nur HTTP 1.1: https://github.com/usebruno/bruno/issues/1728
            allowHTTP1,
        },
    },
    (info) => {
        logger.info('Der Server ist mit HTTPS und Port %d gestartet', info.port);
    },
);

await banner();

// SIGINT durch <Strg>c, SIGTERM z.B. durch "docker stop"
const shutdown = async () => {
    // Pino loggt asynchron
    console.log('Der Server wird heruntergefahren.');
    try {
        await disconnectDB();
    } catch {
        console.log('Fehler beim Trennen der DB-Verbindung.');
    }
    process.exit(0);
};
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
