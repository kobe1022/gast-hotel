import { MAX_PAGE_SIZE, createPageable } from '../service/pageable.mts';
import { type SuchParameterInput, toSuchparameter } from './types.mts';
import { find, findById } from '../service/gast-service.mts';
import { NotFoundError } from '../service/errors.mts';
import { getLogger } from '../../logger/logger.mts';
import { toGraphQLError } from './errors.mts';

const logger = getLogger('query-handler');

const ID_PATTERN = /^[1-9]\d{0,8}$/u;

export const gastHandler = async (id: string) => {
    logger.debug('gastHandler: id=%s', id);
    try {
        if (!ID_PATTERN.test(id)) {
            throw new NotFoundError(`Kein Gast mit ID ${id}`);
        }
        return await findById(Number.parseInt(id, 10));
    } catch (err) {
        throw toGraphQLError(err);
    }
};

export const gaesteHandler = async (input?: SuchParameterInput | null) => {
    logger.debug('gaesteHandler: input=%o', input ?? {});
    try {
        // ohne Paging: bis zur maximalen Seitengroesse
        const pageable = createPageable({ size: MAX_PAGE_SIZE });
        const { content } = await find(toSuchparameter(input), pageable);
        return content;
    } catch (err) {
        throw toGraphQLError(err);
    }
};
