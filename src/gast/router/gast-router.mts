import { find, findById } from '../service/gast-service.mts';
import { BadRequestError } from './errors.mts';
import { Hono } from 'hono';
import { acceptJson } from './accept.mts';
import { createPage } from './page.mts';
import { createPageable } from '../service/pageable.mts';
import { getLogger } from '../../logger/logger.mts';
import { parseId } from '../service/parse-id.mts';
import { rolesRequired } from '../../security/roles-required.mts';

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
router.get('/:id', rolesRequired('gast', 'admin'), acceptJson, async (c) => {
    const { req } = c;
    const id = parseId(req.param('id'));
    logger.debug('get: id=%s', id);
    if (id === undefined) {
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
router.get('/', rolesRequired('gast', 'admin'), acceptJson, async (c) => {
    const queryParams = c.req.query();
    logger.debug('get: queryParams=%o', queryParams);

    const { page, size } = queryParams;
    delete queryParams['page'];
    delete queryParams['size'];

    const pageable = createPageable({ number: page, size });
    const gaesteSlice = await find(queryParams, pageable);
    return c.json(createPage(gaesteSlice, pageable));
});

// =============================================================================
// S u c h e   m i t   Q U E R Y  -  M e t h o d e
// =============================================================================
// https://www.rfc-editor.org/rfc/rfc10008.html

// Die Suchparameter stehen im Body. Wie bei GET erwartet die Suche Strings
const toSuchparameter = (body: unknown): Record<string, string> => {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
        throw new BadRequestError('Ungueltige Suchparameter');
    }
    return Object.fromEntries(
        Object.entries(body).map(([key, value]) => {
            if (!['string', 'number', 'boolean'].includes(typeof value)) {
                throw new BadRequestError(`Ungueltiger Wert bei ${key}`);
            }
            return [key, String(value)];
        }),
    );
};

router.query('/', rolesRequired('gast', 'admin'), acceptJson, async (c) => {
    let requestBody: unknown;
    try {
        requestBody = await c.req.json();
    } catch {
        throw new BadRequestError('Ungueltiges JSON');
    }

    const { page, size, ...suchparameter } = toSuchparameter(requestBody);
    logger.debug('query: page=%s, size=%s, suchparameter=%o', page, size, suchparameter);

    const pageable = createPageable({ number: page, size });
    const gaesteSlice = await find(suchparameter, pageable);
    return c.json(createPage(gaesteSlice, pageable));
});
