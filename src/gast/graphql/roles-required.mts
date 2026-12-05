import { createError, toGraphQLError } from './errors.mts';
import { type JWTPayload } from 'jose';
import { getLogger } from '../../logger/logger.mts';
import { getTokenPayload } from '../../security/token-required.mts';
import { keycloak } from '../../security/keycloak-config.mts';

const logger = getLogger('graphql/roles-required');

/** Rollen des Clients in Keycloak. */
type Rolle = 'admin' | 'gast';

// Token aus dem Request Header extrahieren und verifizieren
const verify = async (headers: Headers) => {
    try {
        return await getTokenPayload(headers.get('Authorization') ?? undefined);
    } catch (err) {
        throw toGraphQLError(err);
    }
};

// Rollen aus der Payload des verifizierten JWTs extrahieren
const getRollen = (payload: JWTPayload): readonly string[] => {
    const access = payload['resource_access'] as
        | Record<string, { roles?: unknown } | undefined>
        | undefined;
    const roles = access?.[keycloak.clientId]?.roles;
    if (!Array.isArray(roles)) {
        throw createError('Erforderliche Rolle nicht vorhanden', 'FORBIDDEN');
    }
    logger.debug('getRollen: roles=%o', roles);
    return roles as string[];
};

/**
 * Für Resolver: gültiger Access Token mit mindestens einer der Rollen.
 * @throws GraphQLError mit dem Code `UNAUTHENTICATED` oder `FORBIDDEN`
 */
export const rolesRequired = async (request: Request, ...roles: Rolle[]) => {
    const rollenToken = getRollen(await verify(request.headers));
    if (!roles.some((role) => rollenToken.includes(role))) {
        throw createError('Erforderliche Rolle nicht vorhanden', 'FORBIDDEN');
    }
};
