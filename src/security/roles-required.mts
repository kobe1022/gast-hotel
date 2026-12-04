/**
 * Das Modul besteht aus der Middleware {@linkcode rolesRequired} für den
 * rollenbasierten Zugriffsschutz der REST-Schnittstelle.
 * @packageDocumentation
 */

import { ForbiddenError } from './errors.mts';
import { type JWTPayload } from 'jose';
import { type TokenVariables } from './token-required.mts';
import { createMiddleware } from 'hono/factory';
import { keycloak } from './keycloak-config.mts';

/** Rollen des Clients in Keycloak. */
type Rolle = 'admin' | 'gast';

// die Rollen stehen im Token bei resource_access.<Client>.roles
const getRollen = (payload: JWTPayload): readonly string[] => {
    const access = payload['resource_access'] as
        | Record<string, { roles?: unknown } | undefined>
        | undefined;
    const roles = access?.[keycloak.clientId]?.roles;
    return Array.isArray(roles) ? (roles as string[]) : [];
};

/**
 * Middleware für Hono: Nach {@linkcode tokenRequired} braucht der Access Token
 * mindestens eine der angegebenen Rollen, sonst ist die Antwort 403.
 * @param rollen Rollen, von denen mindestens eine vorhanden sein muss
 */
export const rolesRequired = (...rollen: Rolle[]) =>
    createMiddleware<{ Variables: TokenVariables }>(async (c, next) => {
        const vorhandeneRollen = getRollen(c.var.tokenPayload);
        if (!rollen.some((rolle) => vorhandeneRollen.includes(rolle))) {
            throw new ForbiddenError('Erforderliche Rolle nicht vorhanden');
        }
        await next(); // oxlint-disable-line node/callback-return
    });
