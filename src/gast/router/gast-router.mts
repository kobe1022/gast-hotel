import { Hono } from 'hono';

export const router = new Hono();

// Platzhalter: die eigentliche Suche per ID inkl. Adresse kommt erst mit
// dem Meilenstein "GET mit ID inkl. Detail" (ueber gast-service.mts und db.mts).
router.get('/:id', async (c) => {
    const id = Number.parseInt(c.req.param('id'), 10);
    if (Number.isNaN(id)) return c.notFound();
    return c.json({ id, nachname: 'Beispiel' });
});
