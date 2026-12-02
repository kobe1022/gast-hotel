import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { corsOptions } from './config/cors-options.mts';
import { router as gastRouter } from './gast/router/gast-router.mts';
import { getLogger } from './logger/logger.mts';
import { healthRouter } from './admin/health-router.mts';
import { paths } from './config/paths.mts';
import { requestLogger } from './logger/request-logger.mts';
import { responseTime } from './logger/response-time.mts';
import { secureHeaders } from 'hono/secure-headers'; // oxlint-disable-line import/max-dependencies

/**
 * Web-Applikation mit Hono. https://e18e.dev/docs/replacements/express#hono
 */
export const app = new Hono();

const logger = getLogger('app');
if (logger.isLevelEnabled('debug')) {
    app.use(responseTime, requestLogger);
}

app.use(secureHeaders(), cors(corsOptions), compress());

app.route(paths.gast, gastRouter);
app.route(paths.health, healthRouter);
