import { cp, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const src = 'src';
const dist = 'dist';
try {
    await stat(dist);
} catch {
    await mkdir(dist);
}

// config.toml und PEM-Dateien fuer TLS kopieren
const resourcesSrc = join(src, 'config');
const resourcesDist = join(dist, src, 'config');
await mkdir(resourcesDist, { recursive: true });
await cp(resourcesSrc, resourcesDist, { recursive: true });
