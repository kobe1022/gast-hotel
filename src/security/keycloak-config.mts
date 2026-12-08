import { getConfig } from '../config/config.mts';

const config = await getConfig();
const { audience, clientId, clientSecret, host, https, issuerExtern, port, realm } =
    config.keycloak;

const schema = https ? 'https' : 'http';
const issuer = `${schema}://${host}:${port}/realms/${realm}`;

/** Daten für den Zugriff auf _Keycloak_ per OIDC. */
export const keycloak = {
    audience,
    clientId,
    clientSecret,
    issuer,
    // Läuft der Server in Docker, enthalten Tokens von außerhalb (z.B. Bruno) die
    // externe Adresse von Keycloak als Aussteller
    issuers: issuerExtern === undefined ? [issuer] : [issuer, issuerExtern],
    tokenUrl: `${issuer}/protocol/openid-connect/token`,
    jwksUrl: `${issuer}/protocol/openid-connect/certs`,
} as const;
