import { GastNeuSchema, type GastNeuType } from '../validation/gast-validation.mts';
import { BadRequestError } from './errors.mts';
import { Hono } from 'hono';
import { createBaseUrl } from './create-base-url.mts';
import { getLogger } from '../../logger/logger.mts';
import { insert } from '../service/gast-write-service.mts';

/**
 * Router für das Schreiben von Gästen.
 */
export const router = new Hono();

const logger = getLogger('gast-write-router');

// =============================================================================
// N e u a n l e g e n
// =============================================================================
router.post('/', async (c) => {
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
