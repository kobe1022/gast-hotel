import { randomUUID } from 'node:crypto';

export const baseURL = 'https://localhost:3000';
export const graphqlURL = `${baseURL}/graphql`;

export const GRAPHQL_RESPONSE_JSON = 'application/graphql-response+json';
export const BEARER = 'Bearer';

// Testdaten aus extras/compose/postgres/init/gast/csv, siehe src/config/dev/db-populate.mts
export const gastIdVorhanden = 20;
export const gastIdNichtVorhanden = 999_999;
export const emailVorhanden = 'lena.becker@acme.de';

// Eindeutige Testdaten fuer Schreib-Tests (POST/PUT), damit wiederholte Laeufe
// ohne Server-Neustart nicht an der Unique-Constraint auf "email" scheitern.
const USERNAME_SUFFIX_LENGTH = 8;
export const randomEmail = (prefix: string) => `${prefix}.${randomUUID()}@example.com`;
export const randomUsername = (prefix: string) =>
    `${prefix}${randomUUID().slice(0, USERNAME_SUFFIX_LENGTH)}`;
