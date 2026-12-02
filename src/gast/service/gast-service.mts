import { adresseTable, gastTable } from '../../db/schema.mts';
import { NotFoundError } from './errors.mts';
import { db } from '../../config/db.mts';
import { eq } from 'drizzle-orm';

/**
 * Fachlogik zum Lesen von Gästen, kennt weder HTTP noch Hono.
 * @param id ID des gesuchten Gastes
 * @returns Der Gast einschließlich Adresse
 * @throws NotFoundError falls es keinen Gast mit der ID gibt
 */
// nur 1:1 (Adresse), bei 1:n (Buchung) wuerde limit(1) weitere Zeilen abschneiden
export const findById = async (id: number) => {
    const [row] = await db
        .select()
        .from(gastTable)
        .leftJoin(adresseTable, eq(gastTable.id, adresseTable.gastId))
        .where(eq(gastTable.id, id))
        .limit(1);

    if (row === undefined) {
        throw new NotFoundError(`Kein Gast mit ID ${id}`);
    }
    return { ...row.gast, adresse: row.adresse }; // Keys = SQL-Tabellennamen, nicht Variablennamen
};
