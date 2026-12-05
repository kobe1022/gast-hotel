/**
 * Das Modul besteht aus dem Router für die Metriken für Prometheus.
 * @packageDocumentation
 */

import { Hono } from 'hono';
import { register } from '@prometheus-io/client';

export const prometheusRouter = new Hono();

prometheusRouter.get('/', async (c) => {
    const text = await register.metrics();
    return c.text(text, 200, { 'Content-Type': register.contentType });
});
