/**
 * Das Modul besteht aus dem Router für die Authentifizierung an der
 * REST-Schnittstelle.
 * @packageDocumentation
 */

import { type TokenVariables, tokenRequired } from './token-required.mts';
import { createProblemDetails, unauthorized } from '../problem-details.mts';
import { Hono } from 'hono';
import { keycloak } from './keycloak-config.mts';
import { paths } from '../config/paths.mts';
import { token } from './keycloak-service.mts';

const FEHLER = 'Fehler beim Authentifizieren';

export const authRouter = new Hono<{ Variables: TokenVariables }>();

// Tokens zu Benutzername und Passwort
authRouter.query(paths.token, async (c) => {
    let requestBody: unknown;
    try {
        requestBody = await c.req.json();
    } catch {
        return createProblemDetails(c, unauthorized, FEHLER);
    }
    if (requestBody === null || typeof requestBody !== 'object') {
        return createProblemDetails(c, unauthorized, FEHLER);
    }

    const { username, password } = requestBody as Record<string, unknown>;
    const result = await token({ username, password });
    if (result === undefined) {
        return createProblemDetails(c, unauthorized, FEHLER);
    }
    return c.json(result);
});

// Wer ist angemeldet? Die Rollen stehen bei resource_access.<Client>.roles
authRouter.get(paths.me, tokenRequired, (c) => {
    const payload = c.get('tokenPayload');
    const access = payload['resource_access'] as
        | Record<string, { roles?: string[] } | undefined>
        | undefined;
    return c.json({
        username: payload['preferred_username'],
        rollen: access?.[keycloak.clientId]?.roles ?? [],
    });
});
