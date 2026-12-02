/**
 * Das Modul besteht aus der Funktion {@linkcode buildWhere}.
 * @packageDocumentation
 */

import { type SQLWrapper, and, eq, gte, ilike } from 'drizzle-orm';
import { adresseTable, gastTable } from '../../db/schema.mts';
import { NotFoundError } from './errors.mts';
import { type Suchparameter } from './suchparameter.mts';
import { getLogger } from '../../logger/logger.mts';

const logger = getLogger('buildWhere');

/**
 * WHERE-Klausel für die flexible Suche nach Gästen bauen.
 * @param suchparameter JSON-Objekt mit Suchparameter. Bei "vorname", "nachname"
 * und "ort" wird mit einem Teilstring gesucht, bei "treuestufe" mit einem
 * Mindestwert, sonst mit Gleichheit.
 * @returns WHERE-Klausel
 * @throws NotFoundError falls kein Suchparameter gueltig ist
 */
export const buildWhere = (suchparameter: Suchparameter) => {
    logger.debug('buildWhere: suchparameter=%o', suchparameter);

    // Beispiel: { nachname: 'a', treuestufe: 2, ort: 'Karlsruhe' }
    // wird zu:
    // WHERE nachname ILIKE %a% AND treuestufe >= 2 AND ort ILIKE %Karlsruhe%
    const conditions: SQLWrapper[] = [];

    Object.entries(suchparameter).forEach(([key, value]) => {
        switch (key) {
            case 'vorname':
                conditions.push(ilike(gastTable.vorname, `%${value}%`));
                break;
            case 'nachname':
                conditions.push(ilike(gastTable.nachname, `%${value}%`));
                break;
            case 'email':
                conditions.push(eq(gastTable.email, value as string));
                break;
            case 'treuestufe': {
                const treuestufe = Number.parseInt(value as string, 10);
                if (!Number.isNaN(treuestufe)) {
                    conditions.push(gte(gastTable.treuestufe, treuestufe));
                }
                break;
            }
            case 'hasNewsletter':
                conditions.push(
                    eq(gastTable.hasNewsletter, String(value).toLowerCase() === 'true'),
                );
                break;
            case 'username':
                conditions.push(eq(gastTable.username, value as string));
                break;
            case 'homepage':
                conditions.push(eq(gastTable.homepage, value as string));
                break;
            case 'plz':
                conditions.push(eq(adresseTable.plz, value as string));
                break;
            case 'ort':
                conditions.push(ilike(adresseTable.ort, `%${value}%`));
                break;
            default:
                break;
        }
    });

    if (conditions.length === 0) {
        logger.debug('buildWhere: Ungueltige Suchparameter');
        throw new NotFoundError('Ungueltige Suchparameter');
    }

    return and(...conditions);
};
