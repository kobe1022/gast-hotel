/**
 * Das Modul besteht aus der Prüfung von Access Tokens mit _jose_.
 * @packageDocumentation
 */

import { InternalServerError, UnauthorizedError } from './errors.mts';
import { type JWTPayload, type JWTVerifyGetKey, createRemoteJWKSet, jwtVerify } from 'jose';
import { JOSEError } from 'jose/errors';
import { getLogger } from '../logger/logger.mts';
import { keycloak } from './keycloak-config.mts';

const logger = getLogger('token-verify');

const algorithms = ['RS256'];

/**
 * Eine Prüffunktion für Tokens erzeugen.
 * @param keys Öffentliche Schlüssel, mit denen die Signatur geprüft wird
 * @param issuers Zulässige Aussteller
 */
export const createTokenVerifier =
    (keys: JWTVerifyGetKey, issuers: readonly string[] = keycloak.issuers) =>
    async (token: string): Promise<JWTPayload> => {
        try {
            // exp und nbf werden implizit geprüft
            const { payload } = await jwtVerify(token, keys, {
                issuer: [...issuers],
                audience: keycloak.audience,
                algorithms,
                requiredClaims: ['exp'],
            });
            return payload;
        } catch (err) {
            if (err instanceof JOSEError) {
                logger.debug('Token abgelehnt: %s', err.code);
                throw new UnauthorizedError('Token nicht (mehr) gueltig');
            }
            logger.error('Token kann nicht geprueft werden: %o', err as object);
            throw new InternalServerError('Token kann nicht geprueft werden');
        }
    };

/** Prüfung mit den öffentlichen Schlüsseln von Keycloak. */
export const verifyToken = createTokenVerifier(createRemoteJWKSet(new URL(keycloak.jwksUrl)));
