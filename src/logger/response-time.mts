import { createMiddleware } from 'hono/factory';
import { getLogger } from './logger.mts';

const logger = getLogger('responseTime');

export const responseTime = createMiddleware(async (c, next) => {
    const start = Date.now();
    await next();
    logger.debug('duration=%dms, status=%d', Date.now() - start, c.res.status);
});
