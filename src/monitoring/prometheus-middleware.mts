/**
 * Middleware, die jede HTTP-Anfrage fuer Prometheus misst (#48).
 * @packageDocumentation
 */

import { createMiddleware } from 'hono/factory';
import { httpRequestDuration } from './prometheus-metrics.mts';
import { routePath } from 'hono/route';

const MILLISECONDS_PER_SECOND = 1000;

export const prometheusMiddleware = createMiddleware(async (c, next) => {
    const start = performance.now();
    await next(); // oxlint-disable-line node/callback-return
    const seconds = (performance.now() - start) / MILLISECONDS_PER_SECOND;
    httpRequestDuration.observe(
        { method: c.req.method, route: routePath(c, -1), status: c.res.status },
        seconds,
    );
});
