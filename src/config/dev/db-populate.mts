import { db, dbAdmin } from '../db.mts';
import { fileURLToPath } from 'node:url';
import { getConfig } from '../config.mts';
import { readFile } from 'node:fs/promises';
import { sql } from 'drizzle-orm';

const sqlDir = new URL('../postgresql/', import.meta.url);

const readSql = (name: string) => readFile(fileURLToPath(new URL(name, sqlDir)), 'utf8');

export const populate = async () => {
    const config = await getConfig();
    if (!config.db.populate) {
        return;
    }

    await db.transaction(async (tx) => {
        await tx.execute(sql.raw(await readSql('drop-table.sql')));
        await tx.execute(sql.raw(await readSql('create-table.sql')));
    });

    // COPY braucht Admin-Rechte -> eigene Connection mit Admin-User
    await dbAdmin.transaction(async (tx) => {
        await tx.execute(sql.raw(await readSql('copy-csv.sql')));
    });
};
