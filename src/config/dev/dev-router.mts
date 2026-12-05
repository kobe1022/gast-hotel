/**
 * Das Modul besteht aus dem Router für die Entwicklung, z.B. Neuladen der DB.
 * @packageDocumentation
 */

import { Hono } from 'hono';
import { getConfig } from '../config.mts';
import { getLogger } from '../../logger/logger.mts';
import { isPopulateAllowed } from './populate-allowed.mts';
import { populate } from './db-populate.mts';
import { rolesRequired } from '../../security/roles-required.mts';

const logger = getLogger('dev-router');

const config = await getConfig();
const allowed = isPopulateAllowed(config.server.nodeEnv, config.db.populate);

export const devRouter = new Hono();

// Ausserhalb der Entwicklung gibt es den Endpunkt nicht
devRouter.post('/db_populate', rolesRequired('admin'), async (c) => {
    if (!allowed) {
        return c.notFound();
    }

    logger.warn('Die DB wird neu geladen');
    await populate();
    return c.json({ db_populate: 'ok' });
});
