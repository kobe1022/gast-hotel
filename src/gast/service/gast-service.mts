/**
 * Das Modul besteht aus Funktionen für die Suche nach Gästen.
 * @packageDocumentation
 */

import { GastDTO, type GastSelect } from './gast-dto.mts';
import { type Suchparameter, suchparameterNamen } from './suchparameter.mts';
import { adresseTable, buchungTable, gastTable } from '../../db/schema.mts';
import { count, eq } from 'drizzle-orm';
import { type AdresseSelect } from './adresse-dto.mts';
import { NotFoundError } from './errors.mts';
import { type Pageable } from './pageable.mts';
import { type Slice } from './slice.mts';
import { buildWhere } from './build-where.mts';
import { db } from '../../config/db.mts';
import { getLogger } from '../../logger/logger.mts'; // oxlint-disable-line import/max-dependencies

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

/**
 * Die Version zu gegebener ID ermitteln.
 * @param id ID des gesuchten Gastes
 * @returns Die Version in einem Promise.
 * @throws NotFoundError falls kein Gast mit der ID existiert
 */
export const findVersionById = async (id: number): Promise<number> => {
    logger.debug('findVersionById: id=%d', id);

    const [row]: { version: number }[] = await db
        .select({ version: gastTable.version })
        .from(gastTable)
        .where(eq(gastTable.id, id))
        .limit(1);

    if (row === undefined) {
        logger.debug('Es gibt keinen Gast mit der ID %d', id);
        throw new NotFoundError(`Kein Gast mit ID ${id}`);
    }

    const { version } = row;
    logger.debug('findVersionById: version=%d', version);
    return version;
};

/**
 * Gibt es einen Gast zur gegebenen ID?
 * @param id ID des gesuchten Gastes
 * @returns true in einem Promise, falls der Gast existiert, sonst false.
 */
export const existsById = async (id: number): Promise<boolean> => {
    logger.debug('existsById: id=%d', id);

    const [row]: { id: number }[] = await db
        .select({ id: gastTable.id })
        .from(gastTable)
        .where(eq(gastTable.id, id))
        .limit(1);

    const exists = row !== undefined;
    logger.debug('existsById: %s', exists);
    return exists;
};

export const createSlice = (gaeste: GastDTO[], totalElements: number): Readonly<Slice<GastDTO>> => {
    const gastSlice: Slice<GastDTO> = { content: gaeste, totalElements };
    logger.debug('createSlice: gastSlice=%o', gastSlice);
    return gastSlice;
};

/**
 * Alle Gäste einer Seite asynchron suchen.
 * @param pageable Maximale Anzahl an Datensätzen und Seitennummer.
 * @returns Die Gäste der Seite in einem Promise.
 * @throws NotFoundError falls die Seite leer ist
 */
export const findAll = async (pageable: Pageable): Promise<Readonly<Slice<GastDTO>>> => {
    const { number, size } = pageable;
    const rows: GastMitAdresseSelect[] = await db
        .select()
        .from(gastTable)
        .leftJoin(adresseTable, eq(gastTable.id, adresseTable.gastId))
        .orderBy(gastTable.id)
        .offset(number * size)
        .limit(size);
    if (rows.length === 0) {
        logger.debug('findAll: Keine Gaeste gefunden');
        throw new NotFoundError(`Ungueltige Seite "${number}"`);
    }

    const [total] = await db.select({ count: count() }).from(gastTable);
    const gaeste = rows.map((row) => new GastDTO(row.gast, row.adresse));
    return createSlice(gaeste, total?.count ?? 0);
};

export const checkKeys = (keys: string[]) => {
    logger.debug('checkKeys: keys=%o', keys);
    // Ist jeder Suchparameter auch eine Property von Gast oder Adresse?
    return keys.every((key) => suchparameterNamen.includes(key));
};

export const checkValues = ({ treuestufe, hasNewsletter }: Suchparameter) => {
    logger.debug('checkValues: treuestufe=%s, hasNewsletter=%s', treuestufe, hasNewsletter);
    // Treuestufe als Ziffer, Newsletter als Wahrheitswert
    return (
        (treuestufe === undefined || /^\d$/u.test(String(treuestufe))) &&
        (hasNewsletter === undefined || /^(?:true|false)$/iu.test(String(hasNewsletter)))
    );
};

/**
 * Gäste asynchron suchen.
 * @param suchparameter JSON-Objekt mit Suchparameter.
 * @param pageable Maximale Anzahl an Datensätzen und Seitennummer.
 * @returns Die gefundenen Gäste in einem Promise.
 * @throws NotFoundError falls keine Gäste gefunden wurden oder die Suchparameter ungueltig sind
 */
export const find = async (
    suchparameter: Record<string, string | undefined>,
    pageable: Pageable,
): Promise<Readonly<Slice<Readonly<GastDTO>>>> => {
    logger.debug('find: suchparameter=%s, pageable=%o', JSON.stringify(suchparameter), pageable);

    // Keine Suchparameter?
    const keys = Object.keys(suchparameter);
    if (keys.length === 0) {
        return await findAll(pageable);
    }

    // Falsche Namen oder Werte fuer Suchparameter?
    if (!checkKeys(keys) || !checkValues(suchparameter as Suchparameter)) {
        logger.debug('Ungueltige Suchparameter');
        throw new NotFoundError('Ungueltige Suchparameter');
    }

    const where = buildWhere(suchparameter as Suchparameter);
    const { number, size } = pageable;

    // Das Resultat ist eine leere Liste, falls nichts gefunden
    const rows: GastMitAdresseSelect[] = await db
        .select()
        .from(gastTable)
        .leftJoin(adresseTable, eq(gastTable.id, adresseTable.gastId))
        .where(where)
        .orderBy(gastTable.id)
        .offset(number * size)
        .limit(size);
    if (rows.length === 0) {
        logger.debug('find: Keine Gaeste gefunden');
        throw new NotFoundError(
            `Keine Gaeste gefunden: ${JSON.stringify(suchparameter)}, Seite ${number + 1}`,
        );
    }

    const gaeste = rows.map((row) => new GastDTO(row.gast, row.adresse));
    const [total] = await db
        .select({ count: count() })
        .from(gastTable)
        .leftJoin(adresseTable, eq(gastTable.id, adresseTable.gastId))
        .where(where);
    return createSlice(gaeste, total?.count ?? 0);
};
