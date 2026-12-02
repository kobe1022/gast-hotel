/**
 * Das Modul besteht aus Typdefinitionen für die Suche in `gast-service.mts`.
 * @packageDocumentation
 */

// Typdefinition für `find`
export type Suchparameter = {
    readonly vorname?: string;
    readonly nachname?: string;
    readonly email?: string;
    readonly treuestufe?: number | string;
    readonly hasNewsletter?: boolean | string;
    readonly username?: string;
    readonly homepage?: string;
    readonly plz?: string;
    readonly ort?: string;
};

// gueltige Namen fuer die Suchparameter
export const suchparameterNamen = [
    'vorname',
    'nachname',
    'email',
    'treuestufe',
    'hasNewsletter',
    'username',
    'homepage',
    'plz',
    'ort',
];
