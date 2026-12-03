import { Pool, type PoolConfig } from 'pg';
import { configURL, getConfig } from './config.mts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { readCertificate } from './db-certificate.mts';
import { relations } from '../db/relations.mts';

// "Top-level await"
const config = await getConfig();
const {
    admin,
    adminPassword,
    cert,
    database,
    host,
    password,
    poolConnectionTimeoutMillis,
    poolIdleTimeoutMillis,
    poolMax,
    tlsMaxVersion,
    tlsMinVersion,
    user,
} = config.db;

// Der Pfad zum Zertifikat ist relativ zum Verzeichnis "src"
const ca = await readCertificate(new URL(cert, new URL('..', configURL)));

const poolConfig: PoolConfig = {
    database,
    host,
    // rejectUnauthorized: das Zertifikat der DB wird immer geprueft, auch wenn
    // NODE_TLS_REJECT_UNAUTHORIZED=0 fuer andere Verbindungen gesetzt ist
    ssl: { ca, rejectUnauthorized: true, minVersion: tlsMinVersion, maxVersion: tlsMaxVersion },
    sslnegotiation: 'direct',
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
