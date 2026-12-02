/**
 * Das Modul besteht aus der Funktion {@linkcode createProblemDetails} für
 * einheitliche Fehlermeldungen gemäß RFC 9457.
 * @packageDocumentation
 */

import { type ClientErrorStatusCode } from 'hono/utils/http-status';
import { type Context } from 'hono';

export const badRequest = 400;
export const unauthorized = 401;
export const forbidden = 403;
export const notFound = 404;
export const preconditionFailed = 412;
export const unprocessableContent = 422;
export const preconditionRequired = 428;
export const internalServerError = 500;

export type ProblemDetailsStatusCode = ClientErrorStatusCode | typeof internalServerError;

export type ProblemDetails = {
    title: string;
    statusCode: ProblemDetailsStatusCode;
    detail: unknown;
};

/**
 * Problem Details für HTTP APIs gemäß RFC 9457.
 * Siehe https://www.rfc-editor.org/rfc/rfc9457
 *
 * @param ctx Context von Hono
 * @param statusCode HTTP-Statuscode
 * @param detail Fehlermeldung oder Liste der Fehler, z.B. von Zod
 * @returns Response gemäß Fetch-API von ES 2015
 */
// oxlint-disable-next-line max-lines-per-function
export const createProblemDetails = (
    ctx: Context,
    statusCode: ProblemDetailsStatusCode,
    detail?: unknown,
): Response => {
    let problemDetails: ProblemDetails;

    switch (statusCode) {
        case badRequest: {
            problemDetails = { title: 'Bad Request', statusCode, detail };
            break;
        }
        case unauthorized: {
            problemDetails = { title: 'Unauthorized', statusCode, detail };
            break;
        }
        case forbidden: {
            problemDetails = { title: 'Forbidden', statusCode, detail };
            break;
        }
        case notFound: {
            problemDetails = { title: 'Not Found', statusCode, detail };
            break;
        }
        case preconditionFailed: {
            problemDetails = {
                title: 'Precondition Failed',
                statusCode,
                detail,
            };
            break;
        }
        case unprocessableContent: {
            problemDetails = {
                title: 'Unprocessable Content',
                statusCode,
                detail,
            };
            break;
        }
        case preconditionRequired: {
            problemDetails = {
                title: 'Precondition Required',
                statusCode,
                detail,
            };
            break;
        }
        case internalServerError: {
            problemDetails = {
                title: 'Internal Server Error',
                statusCode,
                detail,
            };
            break;
        }
        default: {
            problemDetails = { title: 'Client Error', statusCode, detail };
        }
    }

    // https://hono.dev/docs/api/context#json
    const response: Response = ctx.json(problemDetails, statusCode);
    response.headers.set('Content-Type', 'application/problem+json');
    return response;
};
