// oxlint-disable no-magic-numbers

/**
 * Das Modul besteht aus der Middleware {@linkcode trackMetrics} für die
 * Metriken für Prometheus.
 * @packageDocumentation
 */

import { Counter, Histogram, collectDefaultMetrics } from '@prometheus-io/client';
import { createMiddleware } from 'hono/factory';

// Metriken fuer Prometheus mit Default-Daten konfigurieren
collectDefaultMetrics();

// Metrik: gesamte Anzahl an HTTP-Requests
const httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'Gesamte Anzahl an HTTP-Requests',
    labelNames: ['method', 'path', 'status_code'],
});

// Metrik: Histogramm mit Dauer von HTTP-Requests
const httpRequestDurationSeconds = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Dauer von HTTP-Requests in Sekunden',
    labelNames: ['method', 'path', 'status_code'],
    buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10],
});

/**
 * Middleware für Hono, um bei einem eingegangenen Request Metriken für
 * Prometheus zu erzeugen.
 */
// https://hono.dev/docs/guides/middleware
export const trackMetrics = createMiddleware(async (c, next) => {
    const start = Date.now();
    const { path, method } = c.req;

    await next(); // oxlint-disable-line node/callback-return

    const { status } = c.res;
    const duration = (Date.now() - start) / 1000;

    httpRequestsTotal.inc({ method, path, status_code: status });
    httpRequestDurationSeconds.observe({ method, path, status_code: status }, duration);
});
