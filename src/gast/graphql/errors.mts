import {
    EmailExistsError,
    NotFoundError,
    VersionInvalidError,
    VersionOutdatedError,
} from '../service/errors.mts';
import { GraphQLError } from 'graphql';
import { UnauthorizedError } from '../../security/errors.mts';
import { getLogger } from '../../logger/logger.mts';

const logger = getLogger('graphql/errors');

// Yoga uebernimmt diese Fehler in die Property "errors" der Response
export const createError = (message: string, code: string) =>
    new GraphQLError(message, { extensions: { code } });

/** Fehler aus Service und Security in einen `GraphQLError` umwandeln. */
export const toGraphQLError = (err: unknown) => {
    if (err instanceof UnauthorizedError) {
        return createError(err.message, 'UNAUTHENTICATED');
    }
    if (
        err instanceof NotFoundError ||
        err instanceof EmailExistsError ||
        err instanceof VersionInvalidError ||
        err instanceof VersionOutdatedError ||
        (err instanceof Error && err.name === 'ZodError')
    ) {
        return createError((err as Error).message, 'BAD_USER_INPUT');
    }

    // keine Interna nach aussen geben
    logger.error('Interner Fehler: %o', err as object);
    return createError('Interner Fehler', 'INTERNAL_SERVER_ERROR');
};
