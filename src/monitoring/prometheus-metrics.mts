/**
 * Metriken fuer Prometheus: Standard-Metriken (CPU, Speicher, ...) sowie eine
 * Histogram-Metrik fuer Anfragen und Antwortzeiten (#48).
 * @packageDocumentation
 */

import { Histogram, collectDefaultMetrics, register } from '@prometheus-io/client';

collectDefaultMetrics({ register });

/** Dauer der HTTP-Anfragen in Sekunden, je Methode, Pfad und Statuscode. */
export const httpRequestDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Dauer der HTTP-Anfragen in Sekunden',
    labelNames: ['method', 'route', 'status'],
    registers: [register],
});

export { register };
