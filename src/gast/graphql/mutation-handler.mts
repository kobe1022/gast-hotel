import {
    type CreatePayload,
    type DeletePayload,
    type GastNeuInput,
    type GastUpdateInput,
    type UpdatePayload,
    toID,
} from './types.mts';
import { GastNeuSchema, GastUpdateSchema } from '../validation/gast-validation.mts';
import { createError, toGraphQLError } from './errors.mts';
import { deleteFn, insert, update } from '../service/gast-write-service.mts';
import { NotFoundError } from '../service/errors.mts';
import { getLogger } from '../../logger/logger.mts';
import { parseId } from '../service/parse-id.mts';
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
// A e n d e r n
// -----------------------------------------------------------------------------
export const updateHandler = async (input: GastUpdateInput): Promise<UpdatePayload> => {
    logger.debug('updateHandler: input=%o', input);
    try {
        const { id, version, ...daten } = input;
        const idNumber = parseId(id);
        if (idNumber === undefined) {
            throw new NotFoundError(`Kein Gast mit ID ${id}`);
        }
        const gast = GastUpdateSchema.parse({ ...daten, homepage: input.homepage ?? undefined });
        const neueVersion = await update(idNumber, gast, `"${version}"`);
        return { version: neueVersion };
    } catch (err) {
        throw toGraphQLError(err);
    }
};

// -----------------------------------------------------------------------------
// L o e s c h e n
// -----------------------------------------------------------------------------
export const deleteHandler = async (id: string): Promise<DeletePayload> => {
    logger.debug('deleteHandler: id=%s', id);
    try {
        const idNumber = parseId(id);
        if (idNumber === undefined) {
            return { success: false };
        }
        return { success: await deleteFn(idNumber) };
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
