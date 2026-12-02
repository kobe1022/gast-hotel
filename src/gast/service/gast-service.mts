/**
 * Das Modul besteht aus Funktionen für die Suche nach Gästen.
 * @packageDocumentation
 */

import { GastDTO, type GastSelect } from './gast-dto.mts';
import { adresseTable, buchungTable, gastTable } from '../../db/schema.mts';
import { type AdresseSelect } from './adresse-dto.mts';
import { NotFoundError } from './errors.mts';
import { db } from '../../config/db.mts';
import { eq } from 'drizzle-orm';
import { getLogger } from '../../logger/logger.mts';

type GastMitAdresseSelect = { gast: GastSelect; adresse: AdresseSelect | null };

const logger = getLogger('gast-service');

/**
 * Einen Gast asynchron anhand seiner ID suchen und die Adresse und die
 * Buchungen mitladen.
 * @param id ID des gesuchten Gastes
 * @returns Der gefundene Gast in einem Promise.
 * @throws NotFoundError falls kein Gast mit der ID existiert
 */
export const findById = async (id: number): Promise<Readonly<GastDTO>> => {
    logger.debug('findById: id=%d', id);

    // 1:1 (Adresse) per Left Join, Lesen: Keine Transaktion erforderlich
    const [row]: GastMitAdresseSelect[] = await db
        .select()
        .from(gastTable)
        .leftJoin(adresseTable, eq(gastTable.id, adresseTable.gastId))
        .where(eq(gastTable.id, id))
        .limit(1);

    if (row === undefined) {
        logger.debug('Es gibt keinen Gast mit der ID %d', id);
        throw new NotFoundError(`Kein Gast mit ID ${id}`);
    }

    // 1:n (Buchungen) in einer eigenen Abfrage, sonst wuerde limit(1) weitere Zeilen abschneiden
    const buchungen = await db.select().from(buchungTable).where(eq(buchungTable.gastId, id));

    const gastDTO = new GastDTO(row.gast, row.adresse, buchungen);
    logger.debug('findById: gastDTO=%o', gastDTO);
    return gastDTO;
};
