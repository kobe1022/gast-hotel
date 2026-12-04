/**
 * Das Modul besteht aus dem Router, der die Metriken fuer Prometheus bereitstellt.
 * @packageDocumentation
 */

import { Hono } from 'hono';
import { register } from './prometheus-metrics.mts';

export const prometheusRouter = new Hono();

prometheusRouter.get('/', async (c) => {
    c.header('Content-Type', register.contentType);
    return c.body(await register.metrics());
});
