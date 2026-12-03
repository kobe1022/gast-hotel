import { createError, toGraphQLError } from './errors.mts';
import { type JWTPayload } from 'jose';
import { getTokenPayload } from '../../security/token-required.mts';
import { keycloak } from '../../security/keycloak-config.mts';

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

const verify = async (request: Request) => {
    try {
        return await getTokenPayload(request.headers.get('Authorization') ?? undefined);
    } catch (err) {
        throw toGraphQLError(err);
    }
};

/**
 * Für Resolver: gültiger Access Token mit mindestens einer der Rollen.
 * @throws GraphQLError mit dem Code `UNAUTHENTICATED` oder `FORBIDDEN`
 */
export const rolesRequired = async (request: Request, ...rollen: Rolle[]) => {
    const vorhanden = getRollen(await verify(request));
    if (!rollen.some((rolle) => vorhanden.includes(rolle))) {
        throw createError('Erforderliche Rolle nicht vorhanden', 'FORBIDDEN');
    }
};
