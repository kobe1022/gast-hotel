/**
 * Das Modul besteht aus der Funktion {@linkcode parseId}.
 * @packageDocumentation
 */

// groesster Wert des Datentyps "integer" in PostgreSQL
const MAX_ID = 2_147_483_647;
const ID_PATTERN = /^[1-9]\d{0,9}$/u;

/**
 * ID aus einem String lesen.
 * @returns Die ID oder `undefined`, falls der String keine gültige ID ist
 */
export const parseId = (value: string): number | undefined => {
    if (!ID_PATTERN.test(value)) {
        return undefined;
    }
    const id = Number(value);
    return id > MAX_ID ? undefined : id;
};
