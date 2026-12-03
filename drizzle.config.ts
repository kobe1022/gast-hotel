import { configURL, getConfig } from './src/config/config.mts';
import { defineConfig } from 'drizzle-kit';
import { readCertificate } from './src/config/db-certificate.mts';

// "Top-level await"
const config = await getConfig();
const { cert, database, host, password, user } = config.db;
const ca = await readCertificate(new URL(cert, new URL('..', configURL)));

export default defineConfig({
    dialect: 'postgresql',
    schema: './src/db/schema.mts',
    out: './drizzle',
    schemaFilter: ['gast'],
    dbCredentials: {
        host,
        // oxlint-disable-next-line no-magic-numbers
        port: 5432,
        // als Benutzer "gast", damit ihm die Tabellen nach einer Migration gehoeren
        user,
        password,
        database,
        ssl: { ca },
    },
});
