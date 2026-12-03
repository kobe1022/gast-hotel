import { type Config } from '../config.mts';

/**
 * Dürfen die Testdaten neu geladen werden? Dabei gehen alle Daten verloren.
 * @param nodeEnv Wert der Umgebungsvariablen `NODE_ENV`
 * @param populate Schalter `db.populate` in `config.toml`
 */
export const isPopulateAllowed = (nodeEnv: Config['server']['nodeEnv'], populate: boolean) =>
    populate && (nodeEnv === 'development' || nodeEnv === 'test');
