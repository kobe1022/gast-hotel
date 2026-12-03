/**
 * Das Modul besteht aus der Funktion {@linkcode token}, um Tokens von Keycloak
 * anzufordern.
 * @packageDocumentation
 */

import { getLogger } from '../logger/logger.mts';
import { keycloak } from './keycloak-config.mts';

const logger = getLogger('keycloak-service');

/** Typdefinition für Eingabedaten zu einem Token. */
export type TokenData = {
    readonly username: unknown;
    readonly password: unknown;
};

/**
 * Zu Benutzername und Passwort die Tokens bei Keycloak anfordern.
 * @returns Antwort von Keycloak mit `access_token` usw. oder `undefined`, falls
 * die Anmeldung nicht möglich ist
 */
export const token = async ({ username, password }: TokenData): Promise<unknown> => {
    // Passwort und Tokens werden nicht protokolliert
    logger.debug('token: username=%s', username);
    if (typeof username !== 'string' || typeof password !== 'string') {
        return undefined;
    }

    // https://www.rfc-editor.org/rfc/rfc6749#section-4.3
    const body = new URLSearchParams({
        username,
        password,
        grant_type: 'password',
        client_id: keycloak.clientId,
        client_secret: keycloak.clientSecret,
    });

    let response: Response;
    try {
        response = await fetch(keycloak.tokenUrl, { method: 'POST', body });
    } catch (err) {
        logger.warn('Fehler beim Zugriff auf Keycloak: %o', err as object);
        return undefined;
    }

    if (!response.ok) {
        logger.warn('Keycloak lehnt die Anmeldung ab. Statuscode: %d', response.status);
        return undefined;
    }

    return await response.json();
};
