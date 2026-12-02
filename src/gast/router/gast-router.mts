import { find, findById } from '../service/gast-service.mts';
import { Hono } from 'hono';
import { NotFoundError } from '../service/errors.mts';
import { createPage } from './page.mts';
import { createPageable } from '../service/pageable.mts';
import { getLogger } from '../../logger/logger.mts';

/**
 * Router für die Verwaltung von Gästen: nimmt HTTP-Requests entgegen, ruft den
 * Service auf und bildet das Ergebnis auf Statuscodes und JSON ab.
 */
export const router = new Hono();

const logger = getLogger('gast-router');

// =============================================================================
// S u c h e   m i t   P f a d - P a r a m e t e r
// =============================================================================
router.get('/:id', async (c) => {
    const { req } = c;
    const id = Number.parseInt(req.param('id'), 10);
    logger.debug('get: id=%d', id);
    if (Number.isNaN(id)) {
        return c.notFound();
    }

    try {
        const gast = await findById(id);

        // ETags
        // https://hono.dev/docs/api/request#header
        const { version } = gast;
        if (req.header('If-None-Match') === `"${version}"`) {
            logger.debug('get: Not Modified');
            return c.body(null, 304);
        }

        c.header('ETag', `"${version}"`);
        return c.json(gast);
    } catch (err) {
        if (err instanceof NotFoundError) {
            return c.notFound();
        }
        throw err;
    }
});

// =============================================================================
// S u c h e   m i t   Q u e r y - P a r a m e t e r
// =============================================================================
router.get('/', async (c) => {
    const queryParams = c.req.query();
    logger.debug('get: queryParams=%o', queryParams);

    const { page, size } = queryParams;
    delete queryParams['page'];
    delete queryParams['size'];

    const pageable = createPageable({ number: page, size });
    try {
        const gaesteSlice = await find(queryParams, pageable);
        return c.json(createPage(gaesteSlice, pageable));
    } catch (err) {
        if (err instanceof NotFoundError) {
            return c.notFound();
        }
        throw err;
    }
});
