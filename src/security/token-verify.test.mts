import { InternalServerError, UnauthorizedError } from './errors.mts';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { describe, expect, test } from 'vitest';
import { createTokenVerifier } from './token-verify.mts';
import { keycloak } from './keycloak-config.mts';

const { privateKey, publicKey } = await generateKeyPair('RS256');
const fremd = await generateKeyPair('RS256');
const verify = createTokenVerifier(
    createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'RS256' }] }),
);

type Optionen = { issuer?: string; audience?: string; ablauf?: string; key?: typeof privateKey };

const sign = async ({
    issuer = keycloak.issuer,
    audience = 'account',
    ablauf = '5m',
    key = privateKey,
}: Optionen = {}) =>
    await new SignJWT({ preferred_username: 'admin' })
        .setProtectedHeader({ alg: 'RS256' })
        .setIssuer(issuer)
        .setAudience(audience)
        .setExpirationTime(ablauf)
        .sign(key);

describe('verifyToken', () => {
    test('gueltiger Token wird akzeptiert', async () => {
        // when
        const payload = await verify(await sign());

        // then
        expect(payload['preferred_username']).toBe('admin');
    });

    test.each(['https://keycloak:8443/realms/python', 'https://localhost:8843/realms/python'])(
        'interner und externer Aussteller werden akzeptiert: %s',
        async (issuer) => {
            // given
            const mitExtern = createTokenVerifier(
                createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'RS256' }] }),
                ['https://keycloak:8443/realms/python', 'https://localhost:8843/realms/python'],
            );

            // when
            const payload = await mitExtern(await sign({ issuer }));

            // then
            expect(payload['preferred_username']).toBe('admin');
        },
    );

    test.each<[string, Optionen]>([
        ['abgelaufen', { ablauf: '-1m' }],
        ['falscher Aussteller', { issuer: 'https://localhost:8843/realms/anders' }],
        ['falsche Audience', { audience: 'anders' }],
        ['fremde Signatur', { key: fremd.privateKey }],
    ])('abgelehnt: %s', async (_name, optionen) => {
        // given
        const token = await sign(optionen);

        // when / then
        await expect(verify(token)).rejects.toThrow(UnauthorizedError);
    });

    test('abgelehnt: kein JWT', async () => {
        await expect(verify('kein.jwt')).rejects.toThrow(UnauthorizedError);
    });

    test('InternalServerError, wenn die Schluessel nicht geladen werden koennen', async () => {
        // given
        const ohneSchluessel = createTokenVerifier(async () => {
            await Promise.resolve();
            throw new TypeError('fetch failed');
        });

        // when / then
        await expect(ohneSchluessel(await sign())).rejects.toThrow(InternalServerError);
    });
});
