import { type JWTPayload } from 'jose';
import { UnauthorizedError } from './errors.mts';
import { createMiddleware } from 'hono/factory';
import { verifyToken } from './token-verify.mts';

const BEARER = 'Bearer ';

/** Variablen im Context nach erfolgreicher Prüfung. */
export type TokenVariables = { tokenPayload: JWTPayload };

/**
 * Den Access Token aus dem Header `Authorization` prüfen.
 * @returns Payload des gültigen Tokens
 * @throws UnauthorizedError falls der Token fehlt oder ungültig ist
 */
export const getTokenPayload = async (authorization: string | undefined): Promise<JWTPayload> => {
    if (authorization?.startsWith(BEARER) !== true) {
        throw new UnauthorizedError('Authorization fehlt im Header');
    }
    return await verifyToken(authorization.slice(BEARER.length));
};

/**
 * Middleware für Hono: Der Request braucht im Header `Authorization` einen
 * gültigen Access Token, sonst ist die Antwort 401.
 */
export const tokenRequired = createMiddleware<{ Variables: TokenVariables }>(async (c, next) => {
    c.set('tokenPayload', await getTokenPayload(c.req.header('Authorization')));
    await next(); // oxlint-disable-line node/callback-return
});
