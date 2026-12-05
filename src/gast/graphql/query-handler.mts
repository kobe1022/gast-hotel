import { MAX_PAGE_SIZE, createPageable } from '../service/pageable.mts';
import { type SuchParameterInput, toSuchparameter } from './types.mts';
import { find, findById } from '../service/gast-service.mts';
import { NotFoundError } from '../service/errors.mts';
import { getLogger } from '../../logger/logger.mts';
import { parseId } from '../service/parse-id.mts';
import { toGraphQLError } from './errors.mts';

const logger = getLogger('query-handler');

export const gastHandler = async (id: string) => {
    logger.debug('gastHandler: id=%s', id);
    try {
        const idNumber = parseId(id);
        if (idNumber === undefined) {
            throw new NotFoundError(`Kein Gast mit ID ${id}`);
        }
        return await findById(idNumber);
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
