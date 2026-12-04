/**
 * Ein minimaler Keycloak-Ersatz fuer Integrationstests: stellt JWKS- und
 * Token-Endpunkt bereit (wie unter `src/security/keycloak-config.mts`
 * konfiguriert), ohne dass ein echter Keycloak-Server laeuft (#43).
 * @packageDocumentation
 */

import { type IncomingMessage, type ServerResponse } from 'node:http';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:https';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { keycloak } from '../../src/security/keycloak-config.mts';
import { once } from 'node:events';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';

const execFileAsync = promisify(execFile);

const KEY_ID = 'mock-key';
const TOKEN_GUELTIGKEIT = '5m';
const EXPIRES_IN_SECONDS = 300;
const NOT_FOUND = 404;
const UNAUTHORIZED = 401;

type TestUser = { readonly password: string; readonly roles: string[] };

const adminUser: TestUser = { password: 'admin-test', roles: ['admin'] };
const gastUser: TestUser = { password: 'gast-test', roles: ['gast'] };
const testUsers: Record<string, TestUser> = { admin: adminUser, gast: gastUser };

export const adminCredentials = { username: 'admin', password: adminUser.password };

const erzeugeZertifikat = async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mock-keycloak-'));
    const keyPath = join(dir, 'key.pem');
    const certPath = join(dir, 'cert.pem');
    try {
        await execFileAsync('openssl', [
            'req',
            '-x509',
            '-newkey',
            'rsa:2048',
            '-nodes',
            '-days',
            '1',
            '-subj',
            '/CN=localhost',
            '-addext',
            'subjectAltName=DNS:localhost,IP:127.0.0.1',
            '-keyout',
            keyPath,
            '-out',
            certPath,
        ]);
        return { key: await readFile(keyPath), cert: await readFile(certPath) };
    } finally {
        await rm(dir, { recursive: true });
    }
};

const sendeJson = (res: ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
};

const leseBody = async (req: IncomingMessage): Promise<string> => {
    const chunks: Buffer[] = [];
    for await (const chunk of req as AsyncIterable<Buffer>) {
        chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
};

const signiereToken = async (
    privateKey: CryptoKey,
    username: string,
    roles: string[],
): Promise<string> =>
    await new SignJWT({
        preferred_username: username,
        resource_access: { [keycloak.clientId]: { roles } },
    })
        .setProtectedHeader({ alg: 'RS256', kid: KEY_ID })
        .setIssuer(keycloak.issuer)
        .setAudience(keycloak.audience[0] ?? 'account')
        .setExpirationTime(TOKEN_GUELTIGKEIT)
        .sign(privateKey);

const behandleTokenRequest = async (
    req: IncomingMessage,
    res: ServerResponse,
    privateKey: CryptoKey,
) => {
    const body = await leseBody(req);
    const params = new URLSearchParams(body);
    const username = params.get('username') ?? '';
    const password = params.get('password') ?? '';
    const user = testUsers[username];

    if (user === undefined || user.password !== password) {
        sendeJson(res, UNAUTHORIZED, { error: 'invalid_grant' });
        return;
    }

    const accessToken = await signiereToken(privateKey, username, user.roles);
    sendeJson(res, 200, {
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: EXPIRES_IN_SECONDS,
    });
};

/**
 * Startet den Mock-Keycloak unter der in `keycloak-config.mts` konfigurierten
 * Adresse. Die Rueckgabe enthaelt `close`, um den Server wieder zu beenden.
 */
export const startMockKeycloak = async () => {
    const { privateKey, publicKey } = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(publicKey)), alg: 'RS256', use: 'sig', kid: KEY_ID };
    const { key, cert } = await erzeugeZertifikat();

    const jwksPath = new URL(keycloak.jwksUrl).pathname;
    const tokenPath = new URL(keycloak.tokenUrl).pathname;

    const server = createServer({ key, cert }, async (req, res) => {
        if (req.method === 'GET' && req.url === jwksPath) {
            sendeJson(res, 200, { keys: [jwk] });
            return;
        }
        if (req.method === 'POST' && req.url === tokenPath) {
            try {
                await behandleTokenRequest(req, res, privateKey);
            } catch (err) {
                sendeJson(res, 500, { error: String(err) });
            }
            return;
        }
        sendeJson(res, NOT_FOUND, { error: 'not_found' });
    });

    const { hostname, port } = new URL(keycloak.issuer);
    server.listen(Number(port), hostname);
    await once(server, 'listening');

    return {
        close: async () => {
            server.close();
            await once(server, 'close');
        },
    };
};
