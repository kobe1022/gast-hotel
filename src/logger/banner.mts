/**
 * Das Modul enthält die Funktion für das Banner beim Start des Servers.
 * @packageDocumentation
 */

import { release, type, userInfo } from 'node:os';
import figlet from 'figlet';
import { getConfig } from '../config/config.mts';
import { getLogger } from './logger.mts';
import process from 'node:process';

const logger = getLogger('banner');

const config = await getConfig();

/**
 * Ein Banner für den Server-Start.
 */
export const banner = async () => {
    const { host, nodeEnv, port } = config.server;

    const text = await figlet.text('gast-hotel');
    console.log();
    console.log(text);

    // Der Rechnername eines Containers besteht aus 12 hexadezimalen Ziffern
    const isContainer = /^[0-9a-f]{12}$/u.test(host);

    // https://nodejs.org/api/process.html
    logger.info('Node: %s', process.version);
    logger.info('NODE_ENV: %s', nodeEnv ?? 'undefined');
    logger.info('Rechnername: %s', host);
    logger.info('Port: %d', port);
    logger.info('Betriebssystem: %s (%s)', type(), release());
    logger.info('Username: %s', userInfo().username);
    logger.info('Docker Container: %s', isContainer);
};
