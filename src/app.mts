// oxlint-disable import/max-dependencies

import {
    EmailExistsError,
    NotFoundError,
    VersionInvalidError,
    VersionOutdatedError,
} from './gast/service/errors.mts';
import { ForbiddenError, UnauthorizedError } from './security/errors.mts';
import {
    badRequest,
    createProblemDetails,
    forbidden,
    internalServerError,
    notFound,
    preconditionFailed,
    unauthorized,
    unprocessableContent,
} from './problem-details.mts';
import { BadRequestError } from './gast/router/errors.mts';
import { Hono } from 'hono';
import { type ZodError } from 'zod';
import { authRouter } from './security/auth-router.mts';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { corsOptions } from './config/cors-options.mts';
import { devRouter } from './config/dev/dev-router.mts';
import { router as gastRouter } from './gast/router/gast-router.mts';
import { router as gastWriteRouter } from './gast/router/gast-write-router.mts';
import { getLogger } from './logger/logger.mts';
import { graphqlApp } from './gast/graphql/graphql-app.mts';
import { healthRouter } from './admin/health-router.mts';
import { paths } from './config/paths.mts';
import { prometheusMiddleware } from './monitoring/prometheus-middleware.mts';
import { prometheusRouter } from './monitoring/prometheus-router.mts';
import { requestLogger } from './logger/request-logger.mts';
import { responseTime } from './logger/response-time.mts';
import { secureHeaders } from 'hono/secure-headers';

/**
 * Web-Applikation mit Hono. https://e18e.dev/docs/replacements/express#hono
 */
export const app = new Hono();

const logger = getLogger('app');

// -----------------------------------------------------------------------------
// M i d d l e w a r e
// -----------------------------------------------------------------------------
app.use(responseTime);
app.use(prometheusMiddleware);
if (logger.isLevelEnabled('debug')) {
    app.use(requestLogger);
}

app.use(secureHeaders(), cors(corsOptions), compress());

// -----------------------------------------------------------------------------
// R o u t e n
// -----------------------------------------------------------------------------
app.route(paths.gast, gastRouter);
app.route(paths.gast, gastWriteRouter);
app.route(paths.health, healthRouter);
app.route(paths.dev, devRouter);
app.route(paths.auth, authRouter);
app.route(paths.metrics, prometheusRouter);
// Yoga baut eine Hono-App mit Basispfad "/graphql"
app.route('/', graphqlApp);

// -----------------------------------------------------------------------------
// E r r o r   H a n d l e r
// -----------------------------------------------------------------------------
// Alle Fehler werden als "Problem Details" (RFC 9457) mit dem Content-Type
// "application/problem+json" zurueckgeliefert.
// https://hono.dev/docs/api/hono#not-found
app.notFound((c) =>
    createProblemDetails(c, notFound, `Die Ressource ${c.req.path} existiert nicht`),
);

// https://hono.dev/docs/api/exception#handling-httpexceptions
// oxlint-disable-next-line promise/prefer-await-to-callbacks
app.onError((error, c) => {
    if (error instanceof NotFoundError) {
        return createProblemDetails(c, notFound, error.message);
    }

    if (error instanceof BadRequestError) {
        return createProblemDetails(c, badRequest, error.message);
    }

    if (error.name === 'ZodError') {
        return createProblemDetails(c, unprocessableContent, (error as ZodError).issues);
    }

    if (error instanceof EmailExistsError) {
        return createProblemDetails(c, unprocessableContent, error.message);
    }

    if (error instanceof VersionInvalidError || error instanceof VersionOutdatedError) {
        return createProblemDetails(c, preconditionFailed, error.message);
    }

    if (error instanceof UnauthorizedError) {
        return createProblemDetails(c, unauthorized, error.message);
    }

    if (error instanceof ForbiddenError) {
        return createProblemDetails(c, forbidden, error.message);
    }

    logger.error('Interner Fehler: %o', error);
    return createProblemDetails(c, internalServerError, 'Interner Fehler');
});
