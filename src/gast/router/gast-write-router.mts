import {
    GastNeuSchema,
    type GastNeuType,
    GastUpdateSchema,
    type GastUpdateType,
} from '../validation/gast-validation.mts';
import { createProblemDetails, preconditionRequired } from '../../problem-details.mts';
import { deleteFn, insert, update } from '../service/gast-write-service.mts';
import { BadRequestError } from './errors.mts';
import { Hono } from 'hono';
import { createBaseUrl } from './create-base-url.mts';
import { getLogger } from '../../logger/logger.mts';
import { rolesRequired } from '../../security/roles-required.mts';
import { tokenRequired } from '../../security/token-required.mts';

/**
 * Router für das Schreiben von Gästen.
 */
export const router = new Hono();

const logger = getLogger('gast-write-router');

// =============================================================================
// N e u a n l e g e n
// =============================================================================
router.post('/', tokenRequired, rolesRequired('admin'), async (c) => {
    let requestBody: unknown;
    try {
        requestBody = await c.req.json();
    } catch {
        throw new BadRequestError('Ungueltiges JSON');
    }

    // Validierung mit Zod: ZodError wird geworfen, falls Validierung nicht erfolgreich
    const gastNeu: GastNeuType = GastNeuSchema.parse(requestBody);
    logger.debug('post: gastNeu=%o', gastNeu);

    const id = await insert(gastNeu);

    const location = `${createBaseUrl(c.req)}/${id}`;
    const { header, body } = c;
    header('Location', location);
    return body(null, 201);
});

// =============================================================================
// A e n d e r n
// =============================================================================
router.put('/:id', tokenRequired, rolesRequired('admin'), async (c) => {
    const { req } = c;
    const id = Number.parseInt(req.param('id'), 10);
    logger.debug('put: id=%d', id);
    if (Number.isNaN(id)) {
        return c.notFound();
    }

    // https://hono.dev/docs/api/request#header
    const version = req.header('If-Match');
    logger.debug('put: version=%s', version);
    if (version === undefined) {
        return createProblemDetails(c, preconditionRequired, 'Header "If-Match" fehlt');
    }

    let requestBody: unknown;
    try {
        requestBody = await req.json();
    } catch {
        throw new BadRequestError('Ungueltiges JSON');
    }
    const gastUpdate: GastUpdateType = GastUpdateSchema.parse(requestBody);
    logger.debug('put: gastUpdate=%o', gastUpdate);

    const neueVersion = await update(id, gastUpdate, version);
    logger.debug('put: neueVersion=%d', neueVersion);
    return c.body(null, 204, { ETag: `"${neueVersion}"` });
});

// =============================================================================
// L o e s c h e n
// =============================================================================
router.delete('/:id', tokenRequired, rolesRequired('admin'), async (c) => {
    const id = Number.parseInt(c.req.param('id'), 10);
    logger.debug('delete: id=%d', id);
    const { body } = c;
    // DELETE ist idempotent: auch bei einer ungueltigen oder nicht vorhandenen ID kommt 204
    if (Number.isNaN(id)) {
        return body(null, 204);
    }

    await deleteFn(id);
    return body(null, 204);
});
