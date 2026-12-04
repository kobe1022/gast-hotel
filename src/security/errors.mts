// oxlint-disable max-classes-per-file

/**
 * Fehlerklassen für den Zugriffsschutz.
 * @packageDocumentation
 */

/**
 * Error-Klasse für fehlende Authentifizierung.
 */
export class UnauthorizedError extends Error {}

/**
 * Error-Klasse für fehlende Berechtigung (Rolle nicht vorhanden).
 */
export class ForbiddenError extends Error {}

/**
 * Error-Klasse für internen Fehler.
 */
export class InternalServerError extends Error {}
