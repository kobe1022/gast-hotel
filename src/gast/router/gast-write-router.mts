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
import { parseId } from '../service/parse-id.mts';
import { rolesRequired } from '../../security/roles-required.mts';

/**
 * Router für das Schreiben von Gästen.
 */
export const router = new Hono();

const logger = getLogger('gast-write-router');

// =============================================================================
// N e u a n l e g e n
// =============================================================================
router.post('/', rolesRequired('admin'), async (c) => {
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
router.put('/:id', rolesRequired('admin'), async (c) => {
    const { req } = c;
    const id = parseId(req.param('id'));
    logger.debug('put: id=%s', id);
    if (id === undefined) {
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
router.delete('/:id', rolesRequired('admin'), async (c) => {
    const id = parseId(c.req.param('id'));
    logger.debug('delete: id=%s', id);
    const { body } = c;
    // DELETE ist idempotent: auch bei einer ungueltigen oder nicht vorhandenen ID kommt 204
    if (id === undefined) {
        return body(null, 204);
    }

    await deleteFn(id);
    return body(null, 204);
});
