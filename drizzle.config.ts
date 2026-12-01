import { defineConfig } from 'drizzle-kit';
import { getConfig } from './src/config/config.mts';

// "Top-level await"
const config = await getConfig();
const { admin, adminPassword, database, host } = config.db;

export default defineConfig({
    dialect: 'postgresql',
    schema: './src/db/schema.mts',
    out: './drizzle',
    dbCredentials: {
        host,
        // oxlint-disable-next-line no-magic-numbers
        port: 5432,
        // drizzle-kit braucht DDL-Rechte, deshalb der Admin-User statt des App-Users "gast"
        user: admin,
        password: adminPassword,
        database,
    },
});
