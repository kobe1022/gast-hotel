/**
 * Das Modul besteht aus Funktionen für die Schreiboperationen mit Gästen.
 * @packageDocumentation
 */

import { EmailExistsError, VersionInvalidError, VersionOutdatedError } from './errors.mts';
import { type GastNeuType, type GastUpdateType } from '../validation/gast-validation.mts';
import { adresseTable, buchungTable, gastTable } from '../../db/schema.mts';
import { and, eq, ne, sql } from 'drizzle-orm';
import { existsById, findVersionById } from './gast-service.mts';
import { db } from '../../config/db.mts';
import { getLogger } from '../../logger/logger.mts';
import { sendmail } from '../../mail/sendmail.mts';
import { withUniqueEmail } from './email-conflict.mts';

const logger = getLogger('gast-write-service');

/**
 * Error-Klasse für internen Fehler.
 */
export class InternalServerError extends Error {}

// Versionsnummer im If-Match-Header, z.B. "3" einschliesslich der Anfuehrungszeichen
const VERSION_PATTERN = /^"(?<version>\d{1,9})"$/u;

/**
 * Gibt es bereits einen anderen Gast mit der E-Mail-Adresse?
 * @param email Die zu pruefende E-Mail-Adresse
 * @param ausser ID des Gastes, der die E-Mail-Adresse bereits haben darf (beim Aendern)
 * @throws EmailExistsError falls die E-Mail-Adresse bereits existiert
 */
const checkUniqueEmail = async (email: string, ausser?: number): Promise<undefined> => {
    logger.debug('checkUniqueEmail: email=%s, ausser=%s', email, ausser);

    const where =
        ausser === undefined
            ? eq(gastTable.email, email)
            : and(eq(gastTable.email, email), ne(gastTable.id, ausser));
    const [row]: { id: number }[] = await db
        .select({ id: gastTable.id })
        .from(gastTable)
        .where(where)
        .limit(1);
    if (row === undefined) {
        logger.debug('checkUniqueEmail: ok');
        return;
    }

    logger.debug('checkUniqueEmail: email %s existiert', email);
    throw new EmailExistsError(email);
};

// Zeichen mit besonderer Bedeutung in HTML ersetzen, damit Eingaben nicht als HTML wirken
const HTML_ESCAPES: Readonly<Record<string, string>> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};
const escapeHtml = (text: string) =>
    text.replaceAll(/[&<>"']/gu, (character) => HTML_ESCAPES[character] ?? character);

/**
 * Willkommensmail an den neu angelegten Gast schicken.
 */
const sendWillkommensmail = async (id: number, { vorname, nachname, email }: GastNeuType) => {
    const subject = `Willkommen, Gast ${id}`;
    const name = escapeHtml(`${vorname} ${nachname}`);
    const body = `Hallo <strong>${name}</strong>, Ihr Gastkonto mit der ID ${id} ist angelegt.`;

    await sendmail({ subject, body, to: email });
};

// alles oder nichts: Gast, Adresse und Buchungen in einer Transaktion
const insertInTransaction = async ({ adresse, buchungen, ...gast }: GastNeuType) =>
    await db.transaction(async (tx) => {
        const [gastInsert] = await tx
            .insert(gastTable)
            .values(gast)
            .returning({ id: gastTable.id });
        if (gastInsert === undefined) {
            throw new InternalServerError('Der Gast wurde nicht eingefuegt.');
        }
        const { id } = gastInsert;

        await tx.insert(adresseTable).values({ ...adresse, gastId: id });

        if (buchungen.length > 0) {
            // numeric wird von Drizzle als String verarbeitet
            const buchungenInsert = buchungen.map((buchung) => {
                return { ...buchung, betrag: buchung.betrag.toString(), gastId: id };
            });
            await tx.insert(buchungTable).values(buchungenInsert);
        }

        return id;
    });

/**
 * Ein neuer Gast soll angelegt werden, einschließlich Adresse und Buchungen.
 * @param gastNeu Der neu abzulegende Gast
 * @returns Die ID des neu angelegten Gastes
 * @throws EmailExistsError falls die E-Mail-Adresse bereits existiert
 */
export const insert = async (gastNeu: GastNeuType): Promise<number> => {
    logger.debug('insert: gastNeu=%o', gastNeu);
    await checkUniqueEmail(gastNeu.email);

    const gastId = await withUniqueEmail(
        gastNeu.email,
        async () => await insertInTransaction(gastNeu),
    );

    await sendWillkommensmail(gastId, gastNeu);

    logger.debug('insert: gastId=%d', gastId);
    return gastId;
};

/**
 * Versionsnummer aus dem If-Match-Header ermitteln.
 * @param versionStr Inhalt des Headers, z.B. "3" mit den Anfuehrungszeichen
 * @returns Die Versionsnummer
 * @throws VersionInvalidError falls der Header nicht das erwartete Format hat
 */
const parseVersion = (versionStr: string): number => {
    const match = VERSION_PATTERN.exec(versionStr);
    const version = match?.groups?.['version'];
    if (version === undefined) {
        throw new VersionInvalidError(versionStr);
    }
    return Number.parseInt(version, 10);
};

/**
 * Ein vorhandener Gast soll aktualisiert werden (optimistische Synchronisation).
 * @param id ID des zu aktualisierenden Gastes
 * @param gast Neue Daten fuer den Gast (ohne Adresse und Buchungen)
 * @param versionStr Versionsnummer aus dem Header If-Match, z.B. "3"
 * @returns Die neue Versionsnummer
 * @throws NotFoundError falls kein Gast zur ID vorhanden ist
 * @throws VersionInvalidError falls die Versionsnummer ungueltig ist
 * @throws VersionOutdatedError falls die Versionsnummer veraltet ist
 * @throws EmailExistsError falls die E-Mail-Adresse einem anderen Gast gehoert
 */
export const update = async (
    id: number,
    gast: GastUpdateType,
    versionStr: string,
): Promise<number> => {
    logger.debug('update: id=%d, gast=%o, version=%s', id, gast, versionStr);

    const version = parseVersion(versionStr);
    const versionDb = await findVersionById(id);
    if (version < versionDb) {
        logger.debug('update: versionDb=%d (outdated)', versionDb);
        throw new VersionOutdatedError(version);
    }
    if (version > versionDb) {
        logger.debug('update: versionDb=%d (ungueltig)', versionDb);
        throw new VersionInvalidError(versionStr);
    }

    await checkUniqueEmail(gast.email, id);

    // PUT ersetzt die Daten: eine nicht angegebene Homepage wird NULL.
    // Die Bedingung "version = versionDb" erkennt auch Aenderungen, die zwischen der
    // Pruefung oben und dem UPDATE erfolgt sind (Lost Update): dann gibt es keine Zeile.
    const [updated] = await withUniqueEmail(
        gast.email,
        async () =>
            await db
                .update(gastTable)
                .set({
                    ...gast,
                    homepage: gast.homepage ?? null,
                    version: versionDb + 1,
                    aktualisiert: sql`now()`,
                })
                .where(and(eq(gastTable.id, id), eq(gastTable.version, versionDb)))
                .returning({ version: gastTable.version }),
    );
    if (updated === undefined) {
        logger.debug('update: gleichzeitig geaendert');
        throw new VersionOutdatedError(version);
    }

    logger.debug('update: neue Version=%d', updated.version);
    return updated.version;
};

/**
 * Ein Gast wird asynchron anhand seiner ID geloescht. Die Adresse und die
 * Buchungen des Gastes werden durch ON DELETE CASCADE in der DB mitgeloescht.
 *
 * @param id ID des zu loeschenden Gastes
 * @returns true, falls der Gast vorhanden war und geloescht wurde. Sonst false.
 */
export const deleteFn = async (id: number): Promise<boolean> => {
    logger.debug('delete: id=%d', id);

    const exists = await existsById(id);
    if (!exists) {
        return false;
    }

    let deleted = false;
    await db.transaction(async (tx) => {
        const [idDelete] = await tx
            .delete(gastTable)
            .where(eq(gastTable.id, id))
            .returning({ id: gastTable.id });
        deleted = idDelete !== undefined;
    });

    logger.debug('delete: %s', deleted);
    return deleted;
};
