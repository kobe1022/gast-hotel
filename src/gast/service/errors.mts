/**
 * Fehlerklassen der Service-Schicht, z.B. beim DB-Zugriff.
 * @packageDocumentation
 */

/**
 * Error-Klasse für einen nicht gefundenen Gast.
 */
export class NotFoundError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'NotFoundError';
    }
}
