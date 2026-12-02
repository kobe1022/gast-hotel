// oxlint-disable max-classes-per-file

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

/**
 * Error-Klasse für eine bereits existierende E-Mail-Adresse.
 */
export class EmailExistsError extends Error {
    readonly email: string | undefined;

    constructor(email: string | undefined) {
        super(`Die E-Mail-Adresse ${email} existiert bereits.`);
        this.name = 'EmailExistsError';
        this.email = email;
    }
}

/**
 * Error-Klasse für eine ungültige Versionsnummer beim Ändern.
 */
export class VersionInvalidError extends Error {
    readonly version: string | undefined;

    constructor(version: string | undefined) {
        super(`Die Versionsnummer ${version} ist ungueltig.`);
        this.name = 'VersionInvalidError';
        this.version = version;
    }
}

/**
 * Error-Klasse für eine veraltete Versionsnummer beim Ändern.
 */
export class VersionOutdatedError extends Error {
    readonly version: number;

    constructor(version: number) {
        super(`Die Versionsnummer ${version} ist nicht aktuell.`);
        this.name = 'VersionOutdatedError';
        this.version = version;
    }
}
