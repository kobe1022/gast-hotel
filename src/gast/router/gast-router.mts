import { find, findById } from '../service/gast-service.mts';
import { Hono } from 'hono';
import { acceptJson } from './accept.mts';
import { createPage } from './page.mts';
import { createPageable } from '../service/pageable.mts';
import { getLogger } from '../../logger/logger.mts';
import { rolesRequired } from '../../security/roles-required.mts';
import { tokenRequired } from '../../security/token-required.mts';

/**
 * Router für die Verwaltung von Gästen: nimmt HTTP-Requests entgegen, ruft den
 * Service auf und bildet das Ergebnis auf Statuscodes und JSON ab. Fehler aus
 * dem Service (z.B. NotFoundError) werden vom Error Handler in `app.mts` zu
 * Problem Details umgesetzt.
 */
export const router = new Hono();

const logger = getLogger('gast-router');

// =============================================================================
// S u c h e   m i t   P f a d - P a r a m e t e r
// =============================================================================
router.get('/:id', tokenRequired, rolesRequired('gast', 'admin'), acceptJson, async (c) => {
    const { req } = c;
    const id = Number.parseInt(req.param('id'), 10);
    logger.debug('get: id=%d', id);
    if (Number.isNaN(id)) {
        return c.notFound();
    }

    const gast = await findById(id);

    // ETags
    // https://hono.dev/docs/api/request#header
    const { version } = gast;
    // Durch die Kompression macht Hono aus dem ETag einen schwachen ETag (W/"0"),
    // den ein Client bei If-None-Match unveraendert zuruecksendet.
    const ifNoneMatch = req.header('If-None-Match')?.replace(/^W\//u, '');
    if (ifNoneMatch === `"${version}"`) {
        logger.debug('get: Not Modified');
        return c.body(null, 304);
    }

    c.header('ETag', `"${version}"`);
    return c.json(gast);
});

// =============================================================================
// S u c h e   m i t   Q u e r y - P a r a m e t e r
// =============================================================================
router.get('/', tokenRequired, rolesRequired('gast', 'admin'), acceptJson, async (c) => {
    const queryParams = c.req.query();
    logger.debug('get: queryParams=%o', queryParams);

    const { page, size } = queryParams;
    delete queryParams['page'];
    delete queryParams['size'];

    const pageable = createPageable({ number: page, size });
    const gaesteSlice = await find(queryParams, pageable);
    return c.json(createPage(gaesteSlice, pageable));
});
