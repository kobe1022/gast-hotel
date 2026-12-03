import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { getConfig } from './config.mts';
import { relations } from '../db/relations.mts';

// "Top-level await"
const config = await getConfig();
const {
    admin,
    adminPassword,
    database,
    host,
    password,
    poolConnectionTimeoutMillis,
    poolIdleTimeoutMillis,
    poolMax,
    user,
} = config.db;

// TLS fuer die DB-Verbindung ist noch nicht konfiguriert, siehe db.cert/tlsMinVersion/tlsMaxVersion
const poolConfig = {
    database,
    host,
    max: poolMax,
    idleTimeoutMillis: poolIdleTimeoutMillis,
    connectionTimeoutMillis: poolConnectionTimeoutMillis,
};

const pool = new Pool({ ...poolConfig, user, password });
const adminPool = new Pool({ ...poolConfig, user: admin, password: adminPassword });

// "db" fuer die REST-/GraphQL-Schnittstelle, "dbAdmin" z.B. fuer COPY beim Neuladen der Testdaten
export const db = drizzle({ client: pool, relations });
export const dbAdmin = drizzle({ client: adminPool, relations });

/**
 * Alle DB-Verbindungen beim Herunterfahren des Servers trennen.
 */
export const disconnectDB = async () => {
    await Promise.all([pool.end(), adminPool.end()]);
};
