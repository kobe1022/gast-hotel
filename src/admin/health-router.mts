import { Hono } from 'hono';

export const healthRouter = new Hono();

healthRouter.get('/liveness', (c) => c.json({ status: 'up' }));

// TODO sobald db.mts existiert: hier z.B. "SELECT 1" gegen die DB pruefen,
// sonst ist Readiness nur eine zweite Liveness-Route.
healthRouter.get('/readiness', (c) => c.json({ status: 'up' }));
