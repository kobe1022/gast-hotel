/**
 * Das Modul besteht aus der Middleware {@linkcode rolesRequired} für den
 * rollenbasierten Zugriffsschutz der REST-Schnittstelle.
 * @packageDocumentation
 */

import { type TokenVariables, getTokenPayload } from './token-required.mts';
import { ForbiddenError } from './errors.mts';
import { type JWTPayload } from 'jose';
import { createMiddleware } from 'hono/factory';
import { getLogger } from '../logger/logger.mts';
import { keycloak } from './keycloak-config.mts';

const logger = getLogger('security/roles-required');

/** Rollen des Clients in Keycloak. */
type Rolle = 'admin' | 'gast';

// Rollen aus der Payload des verifizierten JWTs extrahieren:
// { ..., "resource_access": { "python-client": { "roles": ["admin"] } } }
const getRollen = (payload: JWTPayload): readonly string[] => {
    const access = payload['resource_access'] as
        | Record<string, { roles?: unknown } | undefined>
        | undefined;
    const roles = access?.[keycloak.clientId]?.roles;
    if (!Array.isArray(roles)) {
        throw new ForbiddenError('Keine Rolle im Token enthalten');
    }
    logger.debug('getRollen: roles=%o', roles);
    return roles as string[];
};

/**
 * Middleware: mindestens eine der geforderten Rollen muss im Token enthalten sein.
 * Prüft den JWT hinsichtlich Signatur, Aussteller, Audience, Ablauf und Rollen.
 * @param roles Rollen als einzelne String-Argumente
 */
export const rolesRequired = (...roles: Rolle[]) =>
    createMiddleware<{ Variables: TokenVariables }>(async (c, next) => {
        // Token aus dem Request Header extrahieren und verifizieren
        const payload = await getTokenPayload(c.req.header('Authorization'));

        // Ist eine der erforderlichen Rollen in der Payload vorhanden?
        const rollenToken = getRollen(payload);
        if (!roles.some((role) => rollenToken.includes(role))) {
            throw new ForbiddenError('Erforderliche Rolle nicht vorhanden');
        }

        // Payload fuer evtl. spaetere Verarbeitung im Context puffern
        c.set('tokenPayload', payload);
        await next(); // oxlint-disable-line node/callback-return
    });
