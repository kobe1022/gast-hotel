import { Hono } from 'hono';
import { db } from '../config/db.mts';
import { getLogger } from '../logger/logger.mts';
import { sql } from 'drizzle-orm';

const SERVICE_UNAVAILABLE = 503;

export const healthRouter = new Hono();

const logger = getLogger('health-router');

healthRouter.get('/liveness', (c) => c.json({ status: 'up' }));

healthRouter.get('/readiness', async (c) => {
    try {
        await db.execute(sql`select 1`);
        return c.json({ status: 'up' });
    } catch (err) {
        logger.error('readiness: DB nicht erreichbar: %o', err as object);
        return c.json({ status: 'down' }, SERVICE_UNAVAILABLE);
    }
});
