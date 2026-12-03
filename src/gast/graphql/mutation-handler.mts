import { type CreatePayload, type GastNeuInput, toID } from './types.mts';
import { createError, toGraphQLError } from './errors.mts';
import { GastNeuSchema } from '../validation/gast-validation.mts';
import { getLogger } from '../../logger/logger.mts';
import { insert } from '../service/gast-write-service.mts';
import { token } from '../../security/keycloak-service.mts';

const logger = getLogger('mutation-handler');

// -----------------------------------------------------------------------------
// N e u a n l e g e n
// -----------------------------------------------------------------------------
export const createHandler = async (input: GastNeuInput): Promise<CreatePayload> => {
    logger.debug('createHandler: input=%o', input);
    try {
        // Validierung mit Zod wie bei REST. Ein "null" gilt als nicht angegeben
        const gastNeu = GastNeuSchema.parse({ ...input, homepage: input.homepage ?? undefined });
        const id = await insert(gastNeu);
        logger.debug('createHandler: id=%d', id);
        return { id: toID(id) };
    } catch (err) {
        throw toGraphQLError(err);
    }
};

// -----------------------------------------------------------------------------
// S e c u r i t y
// -----------------------------------------------------------------------------
export const tokenHandler = async ({
    username,
    password,
}: {
    username: string;
    password: string;
}) => {
    logger.debug('tokenHandler: username=%s', username);
    const result = await token({ username, password });
    if (result === undefined) {
        throw createError('Fehler bei username und/oder Passwort', 'BAD_USER_INPUT');
    }
    return result;
};
