import { createMiddleware } from 'hono/factory';
import { getLogger } from '../../logger/logger.mts';

const logger = getLogger('accept');

const NOT_ACCEPTABLE = 406;

/**
 * Middleware für Hono: Verlangt der Client mit dem Header `Accept` ein Format,
 * das nicht geliefert werden kann, ist die Antwort 406 (Not Acceptable).
 */
export const acceptJson = createMiddleware(async (c, next) => {
    const accept = c.req.header('Accept')?.toLowerCase() ?? '*/*';
    if (!accept.includes('*/*') && !/(?:json|html)/u.test(accept)) {
        logger.debug('accept=%s', accept);
        return c.body(null, NOT_ACCEPTABLE);
    }
    return await next();
});
