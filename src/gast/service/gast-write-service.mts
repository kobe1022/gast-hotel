/**
 * Das Modul besteht aus Funktionen für die Schreiboperationen mit Gästen.
 * @packageDocumentation
 */

import { adresseTable, buchungTable, gastTable } from '../../db/schema.mts';
import { EmailExistsError } from './errors.mts';
import { type GastNeuType } from '../validation/gast-validation.mts';
import { db } from '../../config/db.mts';
import { eq } from 'drizzle-orm';
import { getLogger } from '../../logger/logger.mts';

const logger = getLogger('gast-write-service');

/**
 * Error-Klasse für internen Fehler.
 */
export class InternalServerError extends Error {}

/**
 * Gibt es bereits einen Gast mit der E-Mail-Adresse?
 * @param email Die zu pruefende E-Mail-Adresse
 * @throws EmailExistsError falls die E-Mail-Adresse bereits existiert
 */
const checkUniqueEmail = async (email: string): Promise<undefined> => {
    logger.debug('checkUniqueEmail: email=%s', email);

    const [row]: { id: number }[] = await db
        .select({ id: gastTable.id })
        .from(gastTable)
        .where(eq(gastTable.email, email))
        .limit(1);
    if (row === undefined) {
        logger.debug('checkUniqueEmail: ok');
        return;
    }

    logger.debug('checkUniqueEmail: email %s existiert', email);
    throw new EmailExistsError(email);
};

/**
 * Ein neuer Gast soll angelegt werden, einschließlich Adresse und Buchungen.
 * @param gastNeu Der neu abzulegende Gast
 * @returns Die ID des neu angelegten Gastes
 * @throws EmailExistsError falls die E-Mail-Adresse bereits existiert
 */
export const insert = async (gastNeu: GastNeuType): Promise<number> => {
    logger.debug('insert: gastNeu=%o', gastNeu);
    await checkUniqueEmail(gastNeu.email);

    const { adresse, buchungen, ...gast } = gastNeu;

    // alles oder nichts: Gast, Adresse und Buchungen in einer Transaktion
    const gastId = await db.transaction(async (tx) => {
        const [gastInsert] = await tx
            .insert(gastTable)
            .values(gast)
            .returning({ id: gastTable.id });
        if (gastInsert === undefined) {
            throw new InternalServerError('Der Gast wurde nicht eingefuegt.');
        }
        const { id } = gastInsert;

        await tx.insert(adresseTable).values({ ...adresse, gastId: id });

        if (buchungen !== undefined && buchungen.length > 0) {
            // numeric wird von Drizzle als String verarbeitet
            const buchungenInsert = buchungen.map((buchung) => {
                return { ...buchung, betrag: buchung.betrag.toString(), gastId: id };
            });
            await tx.insert(buchungTable).values(buchungenInsert);
        }

        return id;
    });

    logger.debug('insert: gastId=%d', gastId);
    return gastId;
};
