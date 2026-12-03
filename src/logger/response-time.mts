import { createMiddleware } from 'hono/factory';
import { getLogger } from './logger.mts';

const logger = getLogger('responseTime');

/**
 * Middleware für Hono: Jede Antwort bekommt die Antwortzeit im Header
 * `X-Response-Time`, bei Log-Level "debug" wird sie zusätzlich protokolliert.
 */
// https://hono.dev/docs/guides/middleware
export const responseTime = createMiddleware(async (c, next) => {
    const start = performance.now();
    await next(); // oxlint-disable-line node/callback-return
    const duration = Math.round(performance.now() - start);
    c.header('X-Response-Time', `${duration}ms`);
    logger.debug('duration=%dms, status=%d', duration, c.res.status);
});
