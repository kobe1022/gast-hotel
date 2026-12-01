import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { healthRouter } from './admin/health-router.mts';
import { corsOptions } from './config/cors-options.mts';
import { router as gastRouter } from './gast/router/gast-router.mts';
import { getLogger } from './logger/logger.mts';
import { requestLogger } from './logger/request-logger.mts';
import { responseTime } from './logger/response-time.mts';

/**
 * Web-Applikation mit Hono. https://e18e.dev/docs/replacements/express#hono
 */
export const app = new Hono();

const logger = getLogger('app');
if (logger.isLevelEnabled('debug')) {
    app.use(responseTime, requestLogger);
}

app.use(secureHeaders(), cors(corsOptions), compress());

app.route('/gast', gastRouter);
app.route('/admin/health', healthRouter);
