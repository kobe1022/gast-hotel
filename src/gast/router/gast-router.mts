import { Hono } from 'hono';
import { NotFoundError } from '../service/errors.mts';
import { findById } from '../service/gast-service.mts';

/**
 * Router für die Verwaltung von Gästen: nimmt HTTP-Requests entgegen, ruft den
 * Service auf und bildet das Ergebnis auf Statuscodes und JSON ab.
 */
export const router = new Hono();

router.get('/:id', async (c) => {
    const id = Number.parseInt(c.req.param('id'), 10);
    if (Number.isNaN(id)) {
        return c.notFound();
    }

    try {
        const gast = await findById(id);
        return c.json(gast);
    } catch (err) {
        if (err instanceof NotFoundError) {
            return c.notFound();
        }
        throw err;
    }
});
