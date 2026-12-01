import { join } from 'node:path';
import { pino } from 'pino';
import { getConfig } from '../config/config.mts';

// "Top-level await"
const config = await getConfig();
const { dir, file, level, pretty } = config.log;

const targets: pino.TransportTargetOptions[] = [
    { level, target: 'pino/file', options: { destination: join(dir, file), mkdir: true } },
];

// in config.toml: pretty = true fuer die Konsolenausgabe im Dev-Betrieb
if (pretty) {
    targets.push({
        level,
        target: 'pino-pretty',
        options: { translateTime: 'SYS:standard', colorize: true, singleLine: true },
    });
}

const transport = pino.transport({ targets });
const parentLogger = pino({ level }, transport);

export const getLogger = (context: string) => parentLogger.child({ file: context });
